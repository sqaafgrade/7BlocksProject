import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, firebaseConfigured, googleSignOut } from './firebase';
import { dayNumber, money, prettyDate, readableError, today, validateRental } from './domain';
import { sendOrderEmail } from './email';
import { buildStarterListing, SEED_OWNER_EMAIL, STARTER_CATALOG } from './starterCatalog';
import { prepareStarterImage } from './supabase';
import type {
  AppNotification,
  Booking,
  Contact,
  Listing,
  NotificationType,
  Profile,
  Review,
  Schedule,
  Snapshot,
  Status,
} from './domain';

type NewBooking = Pick<Booking, 'start' | 'end' | 'use' | 'fulfillment' | 'farmerContact' | 'paymentMethod'>;

interface Store {
  data: Snapshot;
  user: Profile | null;
  loading: boolean;
  error: string;
  notifications: AppNotification[];
  clearError: () => void;
  signOut: () => Promise<void>;
  updateProfile: (changes: Partial<Pick<Profile, 'role' | 'phone' | 'address'>>) => Promise<void>;
  saveListing: (listing: Listing) => Promise<void>;
  seedStarterCatalog: () => Promise<number>;
  requestBooking: (listing: Listing, details: NewBooking) => Promise<void>;
  changeStatus: (booking: Booking, status: Status, contact?: Contact) => Promise<void>;
  recordBookingPayment: (booking: Booking, payment: { paymentId: string; paidAt: number }) => Promise<void>;
  submitReview: (booking: Booking, rating: number, comment: string) => Promise<void>;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
}

const Context = createContext<Store | null>(null);
const empty: Snapshot = { listings: [], bookings: [], schedules: {}, reviews: [], notifications: [] };
const webhookUrl = import.meta.env.VITE_NOTIFICATION_WEBHOOK_URL || '';

function sendOptionalWebhook(event: string, payload: Record<string, unknown>) {
  if (!webhookUrl) return;
  void fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, timestamp: Date.now(), ...payload }),
  }).catch(() => {
    /* Optional external webhook failures must never block core workflow. */
  });
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [data, setData] = useState<Snapshot>(empty);
  const dataRef = useRef(data);
  dataRef.current = data;
  const [loading, setLoading] = useState(firebaseConfigured);
  const [error, setError] = useState('');
  const seedingRef = useRef(false);

  const createRecipientNotification = useCallback(
    async (params: {
      recipientId: string;
      senderId: string;
      bookingId: string;
      type: NotificationType;
      title: string;
      body: string;
    }) => {
      if (!db) return;
      const entry: AppNotification = {
        id: crypto.randomUUID(),
        recipientId: params.recipientId,
        senderId: params.senderId,
        bookingId: params.bookingId,
        type: params.type,
        title: params.title,
        body: params.body,
        read: false,
        createdAt: Date.now(),
      };
      await setDoc(doc(db, 'notifications', entry.id), entry);
    },
    [],
  );

  // Strictly scope visible notifications to the signed-in user.
  const notifications = useMemo(() => {
    if (!user) return [];
    return data.notifications
      .filter(n => n.recipientId === user.uid)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [data.notifications, user]);

  const markAllNotificationsRead = useCallback(() => {
    if (!user || !db) return;
    const database = db;
    const unread = dataRef.current.notifications.filter(n => n.recipientId === user.uid && !n.read);
    void Promise.all(unread.map(n => updateDoc(doc(database, 'notifications', n.id), { read: true }))).catch(() => {});
  }, [user]);

  const clearNotifications = useCallback(() => {
    if (!user || !db) return;
    const database = db;
    const mine = dataRef.current.notifications.filter(n => n.recipientId === user.uid);
    void Promise.all(mine.map(n => deleteDoc(doc(database, 'notifications', n.id)))).catch(() => {});
  }, [user]);

  const seedOwnerCatalogInternal = useCallback(async (ownerProfile: Profile): Promise<number> => {
    if (!db) throw new Error('Database is not connected.');
    const database = db;
    if (seedingRef.current) return 0;
    seedingRef.current = true;

    try {
      let activeProfile = ownerProfile;
      if (activeProfile.role !== 'owner') {
        await setDoc(doc(database, 'users', activeProfile.uid), { role: 'owner' }, { merge: true });
        activeProfile = { ...activeProfile, role: 'owner' };
        setUser(prev => (prev && prev.uid === activeProfile.uid ? { ...prev, role: 'owner' } : prev));
      }

      const existingSnap = await getDocs(
        query(collection(database, 'listings'), where('ownerId', '==', activeProfile.uid), limit(50)),
      );
      const existingIds = new Set(existingSnap.docs.map(d => d.id));

      let createdCount = 0;
      for (let i = 0; i < STARTER_CATALOG.length; i++) {
        const template = STARTER_CATALOG[i];
        const listingId = `${activeProfile.uid.slice(0, 8)}-${template.slug}`;
        if (existingIds.has(listingId)) continue;

        const imageUrl = await prepareStarterImage(template.imagePath, {
          uid: activeProfile.uid,
          listingId,
        });
        const listing = buildStarterListing(template, activeProfile, imageUrl, i);

        await runTransaction(database, async tx => {
          const listingRef = doc(database, 'listings', listing.id);
          const scheduleRef = doc(database, 'schedules', listing.id);
          const existing = await tx.get(listingRef);
          if (!existing.exists()) {
            tx.set(listingRef, listing);
            tx.set(scheduleRef, { blockedDays: [], lastBookingId: '', lastAction: '' });
            createdCount += 1;
          }
        });
      }

      return createdCount;
    } finally {
      seedingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    setData(empty);
    setLoading(true);
    const handleError = (e: unknown) => {
      setError(readableError(e));
      setLoading(false);
    };
    const unsubListings = onSnapshot(
      query(collection(db, 'listings'), limit(200)),
      snap => {
        setData(d => ({ ...d, listings: snap.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Listing) }));
        setLoading(false);
      },
      handleError,
    );
    const unsubSchedules = onSnapshot(
      query(collection(db, 'schedules'), limit(200)),
      snap => {
        setData(d => ({
          ...d,
          schedules: Object.fromEntries(snap.docs.map(doc => [doc.id, doc.data() as Schedule])),
        }));
      },
      handleError,
    );
    const unsubReviews = onSnapshot(
      query(collection(db, 'reviews'), limit(300)),
      snap => {
        setData(d => ({
          ...d,
          reviews: snap.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Review),
        }));
      },
      handleError,
    );
    return () => {
      unsubListings();
      unsubSchedules();
      unsubReviews();
    };
  }, []);

  useEffect(() => {
    if (!auth || !db) return;
    const database = db;
    return onAuthStateChanged(auth, async account => {
      if (!account) {
        setUser(null);
        return;
      }
      try {
        const reference = doc(database, 'users', account.uid);
        const saved = await getDoc(reference);
        const isSeedOwner = (account.email || '').toLowerCase() === SEED_OWNER_EMAIL;
        const profile: Profile = {
          uid: account.uid,
          name: account.displayName || 'Farmly member',
          email: account.email || '',
          photo: account.photoURL || '',
          role: isSeedOwner ? 'owner' : 'farmer',
          phone: '',
          address: '',
          ...(saved.exists() ? saved.data() : {}),
        };
        if (!saved.exists()) {
          await setDoc(reference, profile);
        }
        if (account.email) {
          await setDoc(
            doc(database, 'memberEmails', account.uid),
            { uid: account.uid, email: account.email },
            { merge: true },
          );
        }
        setUser(profile);

        // Auto-populate the 6 starter equipment listings + images under vinaybhadane06@gmail.com once.
        if (isSeedOwner) {
          const existingOwned = await getDocs(
            query(collection(database, 'listings'), where('ownerId', '==', account.uid), limit(1)),
          );
          if (existingOwned.empty) {
            await seedOwnerCatalogInternal(profile);
          }
        }
      } catch (e) {
        setError(readableError(e));
      }
    });
  }, [seedOwnerCatalogInternal]);

  useEffect(() => {
    if (!db || !user) return;
    const database = db;
    let incoming: Booking[] = [];
    let outgoing: Booking[] = [];
    const combine = () =>
      setData(d => ({
        ...d,
        bookings: [...new Map([...incoming, ...outgoing].map(b => [b.id, b])).values()],
      }));
    const unsubs = (['ownerId', 'farmerId'] as const).map(field =>
      onSnapshot(
        query(collection(database, 'bookings'), where(field, '==', user.uid)),
        snap => {
          const bookings = snap.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Booking);
          if (field === 'ownerId') incoming = bookings;
          else outgoing = bookings;
          combine();
        },
        e => setError(readableError(e)),
      ),
    );
    const unsubNotifs = onSnapshot(
      query(collection(database, 'notifications'), where('recipientId', '==', user.uid), limit(50)),
      snap => {
        const list = snap.docs.map(doc => ({ ...doc.data(), id: doc.id }) as AppNotification);
        setData(d => ({ ...d, notifications: list }));
      },
      () => {
        /* Ignore transient notification listener errors. */
      },
    );
    return () => {
      unsubs.forEach(u => u());
      unsubNotifs();
      setData(d => ({ ...d, bookings: [], notifications: [] }));
    };
  }, [user?.uid]);

  const signOut = async () => {
    await googleSignOut();
    setUser(null);
  };

  const updateProfile = async (changes: Partial<Pick<Profile, 'role' | 'phone' | 'address'>>) => {
    if (!user) throw new Error('Sign in with Google to update your profile.');
    if (!db) throw new Error('Database is not connected.');
    await setDoc(doc(db, 'users', user.uid), changes, { merge: true });
    setUser({ ...user, ...changes });
  };

  const seedStarterCatalog = async () => {
    if (!user) throw new Error('Sign in with Google first.');
    return seedOwnerCatalogInternal(user);
  };

  const saveListing = async (listing: Listing) => {
    if (!user || user.role !== 'owner' || listing.ownerId !== user.uid) {
      throw new Error('Switch to the equipment owner role to publish.');
    }
    if (!db) throw new Error('Database is not connected.');
    const database = db;
    await runTransaction(database, async tx => {
      const ref = doc(database, 'listings', listing.id);
      const scheduleRef = doc(database, 'schedules', listing.id);
      const existing = await tx.get(ref);
      tx.set(ref, listing);
      if (!existing.exists()) tx.set(scheduleRef, { blockedDays: [], lastBookingId: '', lastAction: '' });
    });
  };

  const requestBooking = async (listing: Listing, details: NewBooking) => {
    if (!user) throw new Error('Sign in with Google to send your rental request.');
    if (user.role !== 'farmer') throw new Error('Switch to the farmer role to request equipment.');
    if (listing.ownerId === user.uid) throw new Error('You cannot rent your own equipment.');
    if (details.use.trim().length < 10) throw new Error('Tell the owner a little more about your planned use.');
    if (details.fulfillment === 'delivery' && !listing.delivery) {
      throw new Error('This owner offers pickup only.');
    }
    if (!db) throw new Error('Database is not connected.');

    const database = db;
    const build = (current: Listing, schedule?: Schedule): Booking => {
      const days = validateRental(current, details.start, details.end, schedule?.blockedDays || []);
      return {
        ...details,
        id: crypto.randomUUID(),
        listingId: current.id,
        listingTitle: current.title,
        listingImage: current.images[0],
        ownerId: current.ownerId,
        farmerId: user.uid,
        farmerName: user.name,
        farmerEmail: user.email,
        days,
        dailyPrice: current.price,
        total: days.length * current.price,
        status: 'pending',
        ownerContact: null,
        paymentStatus: 'unpaid',
        paymentMethod: details.paymentMethod,
        paymentId: '',
        paidAt: 0,
        createdAt: Date.now(),
      };
    };

    let createdBooking: Booking | null = null;
    await runTransaction(database, async tx => {
      const current = await tx.get(doc(database, 'listings', listing.id));
      const schedule = await tx.get(doc(database, 'schedules', listing.id));
      if (!current.exists()) throw new Error('Listing is no longer available.');
      createdBooking = build({ ...current.data(), id: listing.id } as Listing, schedule.data() as Schedule);
      tx.set(doc(database, 'bookings', createdBooking.id), createdBooking);
    });

    const req = createdBooking as Booking | null;
    if (!req) return;

    await createRecipientNotification({
      recipientId: listing.ownerId,
      senderId: user.uid,
      bookingId: req.id,
      type: 'new_order',
      title: `New order: ${req.listingTitle}`,
      body: `${user.name} requested ${prettyDate(req.start)} – ${prettyDate(req.end)} (${money(req.total)}).`,
    });

    const emailSnap = await getDoc(doc(database, 'memberEmails', listing.ownerId)).catch(() => null);
    const ownerEmail = emailSnap?.exists() ? (emailSnap.data().email as string) : '';
    if (ownerEmail) {
      void sendOrderEmail({
        type: 'new_order',
        toEmail: ownerEmail,
        toName: listing.ownerName,
        listingTitle: req.listingTitle,
        start: req.start,
        end: req.end,
        total: req.total,
        otherPartyName: user.name,
        purpose: req.use,
      });
    }

    sendOptionalWebhook('booking.requested', { bookingId: req.id, listingId: listing.id, farmerId: user.uid });
  };

  const changeStatus = async (booking: Booking, status: Status, contact?: Contact) => {
    if (!user) throw new Error('Sign in with Google to manage requests.');
    if (!db) throw new Error('Database is not connected.');
    const database = db;

    const transition = (current: Booking, schedule: Schedule): { booking: Booking; schedule: Schedule } => {
      const isOwner = current.ownerId === user.uid;
      const isFarmer = current.farmerId === user.uid;
      const allowed =
        (isOwner && current.status === 'pending' && ['accepted', 'declined'].includes(status)) ||
        ((isOwner || isFarmer) && ['pending', 'accepted'].includes(current.status) && status === 'cancelled') ||
        (isOwner &&
          current.status === 'accepted' &&
          status === 'completed' &&
          dayNumber(current.end) < dayNumber(today()));
      if (!allowed) throw new Error('This request has changed. Refresh and try again.');

      let blockedDays = schedule.blockedDays;
      if (status === 'accepted') {
        if (!contact?.phone || !contact.address) {
          throw new Error('Add your phone number and pickup address before accepting.');
        }
        if (current.start < today()) {
          throw new Error('These dates are in the past. Ask the farmer to send new dates.');
        }
        if (current.days.some(day => blockedDays.includes(day))) {
          throw new Error('These dates are already booked. Decline this request or ask the farmer for other dates.');
        }
        blockedDays = [...blockedDays, ...current.days];
      }
      if (status === 'cancelled' && current.status === 'accepted') {
        blockedDays = blockedDays.filter(d => !current.days.includes(d));
      }
      return {
        booking: {
          ...current,
          status,
          ownerContact: status === 'accepted' ? contact! : current.ownerContact,
        },
        schedule: { blockedDays, lastBookingId: current.id, lastAction: status },
      };
    };

    await runTransaction(database, async tx => {
      const bookingRef = doc(database, 'bookings', booking.id);
      const scheduleRef = doc(database, 'schedules', booking.listingId);
      const current = await tx.get(bookingRef);
      const schedule = await tx.get(scheduleRef);
      if (!current.exists() || !schedule.exists()) throw new Error('Request or availability not found.');
      const result = transition(current.data() as Booking, schedule.data() as Schedule);
      tx.update(bookingRef, { status: result.booking.status, ownerContact: result.booking.ownerContact });
      if (status === 'accepted' || (status === 'cancelled' && current.data().status === 'accepted')) {
        tx.set(scheduleRef, result.schedule);
      }
    });

    const recipientId = user.uid === booking.ownerId ? booking.farmerId : booking.ownerId;
    const notifType: NotificationType =
      status === 'accepted'
        ? 'order_accepted'
        : status === 'declined'
          ? 'order_rejected'
          : status === 'completed'
            ? 'order_completed'
            : 'order_cancelled';

    const title =
      status === 'accepted'
        ? `Order accepted: ${booking.listingTitle}`
        : status === 'declined'
          ? `Order rejected: ${booking.listingTitle}`
          : status === 'completed'
            ? `Rental completed: ${booking.listingTitle}`
            : `Order cancelled: ${booking.listingTitle}`;

    await createRecipientNotification({
      recipientId,
      senderId: user.uid,
      bookingId: booking.id,
      type: notifType,
      title,
      body: `${user.name} updated ${prettyDate(booking.start)} – ${prettyDate(booking.end)} to ${status}.`,
    });

    if (status === 'accepted' || status === 'declined') {
      let farmerEmail = booking.farmerEmail;
      if (!farmerEmail) {
        const emailSnap = await getDoc(doc(database, 'memberEmails', booking.farmerId)).catch(() => null);
        farmerEmail = emailSnap?.exists() ? (emailSnap.data().email as string) : '';
      }
      if (farmerEmail) {
        void sendOrderEmail({
          type: status === 'accepted' ? 'order_accepted' : 'order_rejected',
          toEmail: farmerEmail,
          toName: booking.farmerName,
          listingTitle: booking.listingTitle,
          start: booking.start,
          end: booking.end,
          total: booking.total,
          otherPartyName: user.name,
          otherPartyPhone: contact?.phone,
          pickupOrDeliveryNote: contact?.address,
        });
      }
    }

    sendOptionalWebhook(`booking.${status}`, { bookingId: booking.id, listingId: booking.listingId });
  };

  const recordBookingPayment = async (booking: Booking, payment: { paymentId: string; paidAt: number }) => {
    if (!user || booking.farmerId !== user.uid) {
      throw new Error('Only the farmer on this booking can pay for it.');
    }
    if (booking.status !== 'accepted' || booking.paymentStatus === 'paid') {
      throw new Error('Only unpaid accepted bookings can be paid.');
    }
    if (!db) throw new Error('Database is not connected.');

    await updateDoc(doc(db, 'bookings', booking.id), {
      paymentStatus: 'paid',
      paymentMethod: 'razorpay',
      paymentId: payment.paymentId,
      paidAt: payment.paidAt,
    });

    await createRecipientNotification({
      recipientId: booking.ownerId,
      senderId: user.uid,
      bookingId: booking.id,
      type: 'payment_received',
      title: `Payment received: ${booking.listingTitle}`,
      body: `${user.name} paid ${money(booking.total)} via Razorpay (${payment.paymentId}).`,
    });

    sendOptionalWebhook('booking.paid', { bookingId: booking.id, paymentId: payment.paymentId });
  };

  const submitReview = async (booking: Booking, rating: number, comment: string) => {
    if (!user || booking.farmerId !== user.uid) {
      throw new Error('Only the renting farmer can submit a review.');
    }
    if (booking.status !== 'completed') {
      throw new Error('Reviews are unlocked after a rental is completed.');
    }
    const cleanComment = comment.trim();
    if (cleanComment.length < 5 || cleanComment.length > 600) {
      throw new Error('Please write at least 5 characters for your review.');
    }
    if (rating < 1 || rating > 5) throw new Error('Select a rating between 1 and 5 stars.');
    if (!db) throw new Error('Database is not connected.');

    const review: Review = {
      id: booking.id,
      bookingId: booking.id,
      listingId: booking.listingId,
      ownerId: booking.ownerId,
      farmerId: user.uid,
      farmerName: user.name,
      rating: Math.round(rating),
      comment: cleanComment,
      createdAt: Date.now(),
    };

    await setDoc(doc(db, 'reviews', booking.id), review);
  };

  return (
    <Context.Provider
      value={{
        data,
        user,
        loading,
        error,
        notifications,
        clearError: () => setError(''),
        signOut,
        updateProfile,
        saveListing,
        seedStarterCatalog,
        requestBooking,
        changeStatus,
        recordBookingPayment,
        submitReview,
        markAllNotificationsRead,
        clearNotifications,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useStore() {
  const context = useContext(Context);
  if (!context) throw new Error('StoreProvider is missing.');
  return context;
}
