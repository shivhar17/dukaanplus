import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { createSeededWorkspaces } from '../data/seedData';
import type {
  AppointmentStatus,
  BusinessCategory,
  BusinessProfile,
  BusinessWorkspaceData,
  Customer,
  GroceryOrder,
  GroceryProduct,
  OrderStatus,
  PaymentMethod,
  PaymentTransaction,
  RepairJob,
  RepairService,
  RepairStatus,
  SalonAppointment,
  SalonService,
  SalonStaff,
  StorefrontConfig,
  SubscriptionPlan,
  Supplier,
  UserAccount,
} from '../types';
import {
  PREMIUM_PRICE_INR,
  generateBookingCode,
  generateCustomerCode,
  generateInvoiceNumber,
  generateOrderNumber,
  generateRepairId,
  getDaysLaterISO,
  getEffectiveSubscription,
  getTodayISO,
  makeSvgIllustration,
  slugify,
} from '../utils/helpers';

const STORAGE_WORKSPACES_KEY = 'dukaanplus_workspaces_v3';
const STORAGE_USER_KEY = 'dukaanplus_user_v1';
const STORAGE_ACCOUNTS_KEY = 'dukaanplus_accounts_v1';
const STORAGE_PHONE_DIRECTORY_KEY = 'dukaanplus_phone_ids_v1';

interface StoredOwnerAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  businessId?: string;
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits || phone.trim();
}

function stripUndefined<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

interface RegisterBusinessInput {
  name: string;
  category: BusinessCategory;
  description: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  openingHours: string;
  upiId?: string;
  plan?: SubscriptionPlan;
}

interface AppContextValue {
  currentUser: UserAccount | null;
  workspaces: Record<string, BusinessWorkspaceData>;
  activeBusiness: BusinessWorkspaceData | null;
  isFirebaseLive: boolean;
  isFirestoreReady: boolean;
  cloudSyncError: string | null;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signup: (name: string, email: string, phone: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; message: string }>;
  logout: () => Promise<void>;
  loginDemo: (category: BusinessCategory) => void;
  registerBusiness: (input: RegisterBusinessInput) => BusinessProfile;
  getBusinessBySlug: (slug: string) => BusinessWorkspaceData | undefined;
  fetchBusinessBySlug: (slug: string) => Promise<BusinessWorkspaceData | undefined>;
  subscribeToBusiness: (businessId: string) => () => void;
  hydrateSharedBusiness: (biz: BusinessWorkspaceData) => void;
  resetDemoData: () => void;
  updateStorefront: (
    businessId: string,
    storefront: Partial<StorefrontConfig>,
    profilePatch?: Partial<BusinessProfile>
  ) => void;
  updateSubscriptionPlan: (
    businessId: string,
    plan: SubscriptionPlan,
    paymentMethod?: 'Free' | 'UPI' | 'Cash',
    note?: string
  ) => void;
  // Grocery
  addGroceryCategory: (businessId: string, name: string) => void;
  addProduct: (businessId: string, product: Omit<GroceryProduct, 'id'>) => void;
  updateProduct: (businessId: string, product: GroceryProduct) => void;
  deleteProduct: (businessId: string, productId: string) => void;
  createGroceryOrder: (
    businessId: string,
    order: Omit<GroceryOrder, 'id' | 'orderNumber' | 'createdAt' | 'status' | 'stockDeducted'>
  ) => GroceryOrder;
  updateOrderStatus: (businessId: string, orderId: string, status: OrderStatus) => void;
  addSupplier: (businessId: string, supplier: Omit<Supplier, 'id'>) => void;
  // Salon
  addSalonService: (businessId: string, service: Omit<SalonService, 'id'>) => void;
  updateSalonService: (businessId: string, service: SalonService) => void;
  deleteSalonService: (businessId: string, serviceId: string) => void;
  addStaff: (businessId: string, member: Omit<SalonStaff, 'id'>) => void;
  toggleStaffAvailability: (businessId: string, staffId: string) => void;
  updateSalonWorkingHours: (
    businessId: string,
    hours: { start: string; end: string; holidays: string[] }
  ) => void;
  checkSlotConflict: (
    businessId: string,
    date: string,
    timeSlot: string,
    durationMinutes: number,
    staffId?: string
  ) => { conflict: boolean; reason?: string };
  createAppointment: (
    businessId: string,
    input: {
      customerName: string;
      customerPhone: string;
      serviceId: string;
      staffId?: string;
      date: string;
      timeSlot: string;
      paymentMethod?: PaymentMethod;
    }
  ) => { ok: boolean; appointment?: SalonAppointment; error?: string };
  updateAppointmentStatus: (
    businessId: string,
    appointmentId: string,
    status: AppointmentStatus,
    delayMinutes?: number,
    delayNote?: string
  ) => void;
  lookupAppointment: (
    businessId: string,
    bookingOrUserId: string,
    phone: string
  ) => SalonAppointment | undefined;
  // Repair
  addRepairService: (businessId: string, service: Omit<RepairService, 'id'>) => void;
  deleteRepairService: (businessId: string, serviceId: string) => void;
  createRepairJob: (
    businessId: string,
    input: Omit<RepairJob, 'id' | 'repairId' | 'createdAt' | 'status'>
  ) => RepairJob;
  updateRepairStatus: (
    businessId: string,
    id: string,
    status: RepairStatus,
    finalCost?: number,
    notes?: string
  ) => void;
  lookupRepairStatus: (businessId: string, repairId: string, phone: string) => RepairJob | undefined;
  // Shared
  addCustomer: (businessId: string, customer: Omit<Customer, 'id' | 'customerCode'>) => void;
  markPaymentPaid: (businessId: string, paymentId: string, method: PaymentMethod) => void;
  addPaymentRecord: (businessId: string, payment: Omit<PaymentTransaction, 'id' | 'invoiceNumber'>) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workspaces, setWorkspaces] = useState<Record<string, BusinessWorkspaceData>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WORKSPACES_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore parse errors
    }
    return createSeededWorkspaces();
  });

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_USER_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return null;
  });

  const [ownerAccounts, setOwnerAccounts] = useState<StoredOwnerAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const [phoneDirectory, setPhoneDirectory] = useState<Record<string, string>>(() => {
    const dir: Record<string, string> = {};
    try {
      const saved = localStorage.getItem(STORAGE_PHONE_DIRECTORY_KEY);
      if (saved) Object.assign(dir, JSON.parse(saved));
    } catch {
      // ignore
    }
    Object.values(workspaces).forEach((biz) => {
      biz.customers.forEach((c) => {
        const norm = normalizePhone(c.phone);
        if (norm && c.customerCode && !dir[norm]) {
          dir[norm] = c.customerCode;
        }
      });
    });
    return dir;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WORKSPACES_KEY, JSON.stringify(workspaces));
    } catch {
      // ignore storage quota errors
    }
  }, [workspaces]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(ownerAccounts));
    } catch {
      // ignore
    }
  }, [ownerAccounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PHONE_DIRECTORY_KEY, JSON.stringify(phoneDirectory));
    } catch {
      // ignore
    }
  }, [phoneDirectory]);

  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  // Live Firestore subscription when Firebase is configured
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !currentUser?.businessId) return;
    const bizRef = doc(db, 'businesses', currentUser.businessId);
    const unsub = onSnapshot(
      bizRef,
      (snap) => {
        setCloudSyncError(null);
        if (snap.exists()) {
          const remote = snap.data() as BusinessWorkspaceData;
          if (remote?.profile?.id) {
            setWorkspaces((prev) => ({ ...prev, [remote.profile.id]: remote }));
          }
        }
      },
      (err) => {
        setCloudSyncError(err?.message || 'Firestore connection failed.');
      }
    );
    return () => unsub();
  }, [currentUser?.businessId]);

  // Keep open tabs (e.g. Storefront tab -> Dashboard tab) synchronized in real time
  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const raw = localStorage.getItem(STORAGE_WORKSPACES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, BusinessWorkspaceData>;
          setWorkspaces((prev) => (JSON.stringify(prev) === raw ? prev : parsed));
        }
        const rawUser = localStorage.getItem(STORAGE_USER_KEY);
        if (rawUser) {
          const parsedUser = JSON.parse(rawUser) as UserAccount;
          setCurrentUser((prev) => (JSON.stringify(prev) === rawUser ? prev : parsedUser));
        }
        const rawAccounts = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
        if (rawAccounts) {
          const parsedAcc = JSON.parse(rawAccounts) as StoredOwnerAccount[];
          setOwnerAccounts((prev) => (JSON.stringify(prev) === rawAccounts ? prev : parsedAcc));
        }
        const rawDir = localStorage.getItem(STORAGE_PHONE_DIRECTORY_KEY);
        if (rawDir) {
          const parsedDir = JSON.parse(rawDir) as Record<string, string>;
          setPhoneDirectory((prev) => (JSON.stringify(prev) === rawDir ? prev : parsedDir));
        }
      } catch {
        // ignore parse errors
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === STORAGE_WORKSPACES_KEY ||
        e.key === STORAGE_USER_KEY ||
        e.key === STORAGE_ACCOUNTS_KEY ||
        e.key === STORAGE_PHONE_DIRECTORY_KEY
      ) {
        syncFromStorage();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', syncFromStorage);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', syncFromStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(STORAGE_USER_KEY);
      }
    } catch {
      // ignore
    }
  }, [currentUser]);

  const activeBusiness =
    currentUser?.businessId && workspaces[currentUser.businessId]
      ? workspaces[currentUser.businessId]
      : null;

  const login = async (email: string, password: string) => {
    if (!email.trim() || !password.trim()) {
      return { ok: false, error: 'Please enter both email and password.' };
    }
    if (isFirebaseConfigured && auth) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        let userName = cred.user.displayName || email.split('@')[0];
        let userPhone = '';
        let matchedBizId: string | undefined;

        if (db) {
          try {
            const userSnap = await getDoc(doc(db, 'users', cred.user.uid));
            if (userSnap.exists()) {
              const uData = userSnap.data() as Partial<UserAccount>;
              userName = uData.name || userName;
              userPhone = uData.phone || '';
              matchedBizId = uData.businessId;
            }
            if (matchedBizId) {
              const bizSnap = await getDoc(doc(db, 'businesses', matchedBizId));
              if (bizSnap.exists()) {
                const remoteBiz = bizSnap.data() as BusinessWorkspaceData;
                setWorkspaces((prev) => ({ ...prev, [remoteBiz.profile.id]: remoteBiz }));
              }
            } else {
              const q = query(
                collection(db, 'businesses'),
                where('profile.ownerId', '==', cred.user.uid)
              );
              const qSnap = await getDocs(q);
              if (!qSnap.empty) {
                const remoteBiz = qSnap.docs[0].data() as BusinessWorkspaceData;
                matchedBizId = remoteBiz.profile.id;
                setWorkspaces((prev) => ({ ...prev, [remoteBiz.profile.id]: remoteBiz }));
              }
            }
          } catch {
            // fallback to local cache if offline
          }
        }

        if (!matchedBizId) {
          const existingBiz = Object.values(workspaces).find(
            (w) =>
              w.profile.ownerId === cred.user.uid ||
              w.profile.email.toLowerCase() === email.trim().toLowerCase()
          );
          matchedBizId = existingBiz?.profile.id;
        }

        setCurrentUser({
          id: cred.user.uid,
          name: userName,
          email: cred.user.email || email,
          phone: userPhone,
          businessId: matchedBizId,
        });
        return { ok: true };
      } catch (err: unknown) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Firebase login failed.',
        };
      }
    }

    // Local Presentation Mode: check saved owner accounts first
    const normalizedEmail = email.trim().toLowerCase();
    const savedAccount = ownerAccounts.find(
      (acc) => acc.email.toLowerCase() === normalizedEmail
    );

    if (savedAccount) {
      if (savedAccount.password !== password) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
      const matchedBiz =
        (savedAccount.businessId && workspaces[savedAccount.businessId]) ||
        Object.values(workspaces).find(
          (w) =>
            w.profile.ownerId === savedAccount.id ||
            w.profile.email.toLowerCase() === normalizedEmail
        );

      setCurrentUser({
        id: savedAccount.id,
        name: savedAccount.name,
        email: savedAccount.email,
        phone: savedAccount.phone,
        businessId: matchedBiz?.profile.id || savedAccount.businessId,
      });
      return { ok: true };
    }

    // Also allow logging directly into the 3 pre-seeded demo businesses by email
    const matchedDemoBiz = Object.values(workspaces).find(
      (w) => w.profile.email.toLowerCase() === normalizedEmail
    );
    if (matchedDemoBiz) {
      setCurrentUser({
        id: matchedDemoBiz.profile.ownerId,
        name: `${matchedDemoBiz.profile.name} Owner`,
        email: matchedDemoBiz.profile.email,
        phone: matchedDemoBiz.profile.phone,
        businessId: matchedDemoBiz.profile.id,
      });
      return { ok: true };
    }

    return {
      ok: false,
      error:
        'No owner account found in this browser. Local Demo Mode stores accounts per browser — connect Firebase keys in Vercel to log in across laptop and phone.',
    };
  };

  const signup = async (name: string, email: string, phone: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!name.trim() || !normalizedEmail || password.length < 6) {
      return { ok: false, error: 'Enter name, valid email, and password (min 6 characters).' };
    }
    if (isFirebaseConfigured && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        const newUser: UserAccount = {
          id: cred.user.uid,
          name: name.trim(),
          email: normalizedEmail,
          phone: phone.trim(),
        };
        if (db) {
          await setDoc(doc(db, 'users', cred.user.uid), newUser).catch(() => {});
        }
        setCurrentUser(newUser);
        return { ok: true };
      } catch (err: unknown) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Firebase signup failed.',
        };
      }
    }

    const existingAccount = ownerAccounts.find(
      (acc) => acc.email.toLowerCase() === normalizedEmail
    );
    if (existingAccount) {
      return {
        ok: false,
        error: 'An owner account with this email already exists. Please use Login instead.',
      };
    }

    const newOwner: StoredOwnerAccount = {
      id: `owner-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password,
    };

    const nextAccounts = [...ownerAccounts, newOwner];
    setOwnerAccounts(nextAccounts);
    try {
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(nextAccounts));
    } catch {
      // ignore
    }

    setCurrentUser({
      id: newOwner.id,
      name: newOwner.name,
      email: newOwner.email,
      phone: newOwner.phone,
    });
    return { ok: true };
  };

  const resetPassword = async (email: string) => {
    if (!email.trim()) {
      return { ok: false, message: 'Enter your registered email address.' };
    }
    if (isFirebaseConfigured && auth) {
      try {
        await sendPasswordResetEmail(auth, email);
        return { ok: true, message: 'Password reset link sent to your email.' };
      } catch (err: unknown) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Unable to send reset email.',
        };
      }
    }
    return {
      ok: true,
      message: `Password reset instructions prepared for ${email}. (In Local Demo Mode, you can sign in directly or use Instant Demo Login.)`,
    };
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
    }
    setCurrentUser(null);
  };

  const loginDemo = (category: BusinessCategory) => {
    const map: Record<BusinessCategory, string> = {
      grocery: 'biz-sharma-kirana',
      salon: 'biz-glow-grace',
      repair: 'biz-quickfix-care',
    };
    const bizId = map[category];
    const biz = workspaces[bizId];
    if (!biz) return;
    setCurrentUser({
      id: biz.profile.ownerId,
      name: `${biz.profile.name} Owner`,
      email: biz.profile.email,
      phone: biz.profile.phone,
      businessId: biz.profile.id,
    });
  };

  const registerBusiness = (input: RegisterBusinessInput): BusinessProfile => {
    const id = `biz-${Date.now()}`;
    const baseSlug = slugify(input.name) || 'my-business';
    const slugExists = Object.values(workspaces).some((w) => w.profile.slug === baseSlug);
    const slug = slugExists ? `${baseSlug}-${Math.floor(100 + Math.random() * 900)}` : baseSlug;

    const categoryDefaults: Record<
      BusinessCategory,
      { theme: string; emoji: string; template: StorefrontConfig['template']; banner: string }
    > = {
      grocery: {
        theme: '#059669',
        emoji: '🛒',
        template: 'fresh',
        banner: 'Fresh daily essentials & fast local delivery!',
      },
      salon: {
        theme: '#2563eb',
        emoji: '💇‍♀️',
        template: 'modern',
        banner: 'Book your appointment online in 30 seconds!',
      },
      repair: {
        theme: '#1d4ed8',
        emoji: '🔧',
        template: 'classic',
        banner: 'Trusted device repair & live status tracking!',
      },
    };
    const cfg = categoryDefaults[input.category];

    const profile: BusinessProfile = {
      id,
      ownerId: currentUser?.id || `owner-${Date.now()}`,
      slug,
      name: input.name,
      category: input.category,
      description: input.description,
      phone: input.phone,
      email: input.email || currentUser?.email || '',
      address: input.address,
      city: input.city,
      openingHours: input.openingHours || '9:00 AM - 9:00 PM',
      upiId: input.upiId || '',
      createdAt: getTodayISO(),
      subscription: {
        plan: input.plan || 'freemium',
        monthlyPrice: input.plan === 'premium' ? PREMIUM_PRICE_INR : 0,
        billingCycle: 'monthly',
        status: 'active',
        startedAt: getTodayISO(),
        renewsAt: getDaysLaterISO(30),
        paymentMethod: input.plan === 'premium' ? 'UPI' : 'Free',
        history: [
          {
            id: `sub-${Date.now()}`,
            plan: input.plan || 'freemium',
            amount: input.plan === 'premium' ? PREMIUM_PRICE_INR : 0,
            method: input.plan === 'premium' ? 'UPI' : 'Free',
            date: getTodayISO(),
            note:
              input.plan === 'premium'
                ? 'Premium ₹299/month activated during onboarding'
                : 'Freemium ₹0/month plan activated',
          },
        ],
      },
      storefront: {
        template: cfg.template,
        logoUrl: makeSvgIllustration(input.name.slice(0, 2).toUpperCase(), '#e0f2fe', cfg.emoji),
        coverUrl: makeSvgIllustration(input.name, '#eff6ff', cfg.emoji),
        themeColor: cfg.theme,
        accentColor: '#059669',
        promoBanner: cfg.banner,
        showPromoBanner: true,
        showCategoriesOrServices: true,
        showContactSection: true,
        whatsappUrl: `https://wa.me/91${input.phone.replace(/\D/g, '')}`,
        published: true,
      },
    };

    const newWorkspace: BusinessWorkspaceData = {
      profile,
      customers: [],
      payments: [],
      groceryCategories:
        input.category === 'grocery'
          ? [
              { id: 'cat-default-1', name: 'Staples & Grains' },
              { id: 'cat-default-2', name: 'Dairy & Snacks' },
            ]
          : [],
      products: [],
      orders: [],
      suppliers: [],
      salonServices: [],
      staff: [],
      appointments: [],
      salonWorkingHours: { start: '10:00', end: '20:00', holidays: [] },
      repairServices: [],
      repairs: [],
    };

    setWorkspaces((prev) => {
      const next = { ...prev, [id]: newWorkspace };
      try {
        localStorage.setItem(STORAGE_WORKSPACES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    if (isFirebaseConfigured && db) {
      queueMicrotask(() => {
        try {
          if (!db) return;
          setDoc(doc(db, 'businesses', id), stripUndefined(newWorkspace))
            .then(() => setCloudSyncError(null))
            .catch((err) => setCloudSyncError(err?.message || 'Firestore write failed.'));
          setDoc(
            doc(db, 'users', profile.ownerId),
            stripUndefined({ businessId: id }),
            { merge: true }
          ).catch(() => {});
        } catch {
          // ignore
        }
      });
    }

    const ownerId = profile.ownerId;
    setOwnerAccounts((prev) => {
      const updated = prev.map((acc) =>
        acc.id === ownerId || acc.email.toLowerCase() === profile.email.toLowerCase()
          ? { ...acc, businessId: id }
          : acc
      );
      try {
        localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    setCurrentUser((prev) =>
      prev
        ? { ...prev, businessId: id }
        : {
            id: profile.ownerId,
            name: `${input.name} Owner`,
            email: profile.email,
            phone: profile.phone,
            businessId: id,
          }
    );
    return profile;
  };

  const getBusinessBySlug = (slug: string) =>
    Object.values(workspaces).find((w) => w.profile.slug === slug);

  const fetchBusinessBySlug = useCallback(
    async (slug: string): Promise<BusinessWorkspaceData | undefined> => {
      if (!isFirebaseConfigured || !db) return undefined;
      try {
        // Query by published == true so Firestore security rules allow public reads without needing a composite index
        const q = query(
          collection(db, 'businesses'),
          where('profile.storefront.published', '==', true)
        );
        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 4000)
        );
        const snap = await Promise.race([getDocs(q), timeoutPromise]);
        if (!snap || snap.empty) return undefined;
        const matchDoc = snap.docs
          .map((d) => d.data() as BusinessWorkspaceData)
          .find((b) => b?.profile?.slug === slug);
        if (!matchDoc?.profile?.id) return undefined;
        setWorkspaces((prev) => ({ ...prev, [matchDoc.profile.id]: matchDoc }));
        return matchDoc;
      } catch {
        return undefined;
      }
    },
    []
  );

  const subscribeToBusiness = useCallback((businessId: string): (() => void) => {
    if (!isFirebaseConfigured || !db || !businessId) return () => {};
    const bizRef = doc(db, 'businesses', businessId);
    return onSnapshot(
      bizRef,
      (snap) => {
        if (snap.exists()) {
          const remote = snap.data() as BusinessWorkspaceData;
          if (remote?.profile?.id) {
            setWorkspaces((prev) => ({ ...prev, [remote.profile.id]: remote }));
          }
        }
      },
      () => {
        // ignore snapshot errors on public storefront
      }
    );
  }, []);

  const hydrateSharedBusiness = useCallback((biz: BusinessWorkspaceData) => {
    setWorkspaces((prev) => {
      const existing = prev[biz.profile.id];
      const merged: BusinessWorkspaceData = existing
        ? {
            ...existing,
            profile: biz.profile,
            groceryCategories:
              biz.groceryCategories.length > 0 ? biz.groceryCategories : existing.groceryCategories,
            products: biz.products.length > 0 ? biz.products : existing.products,
            salonServices:
              biz.salonServices.length > 0 ? biz.salonServices : existing.salonServices,
            staff: biz.staff.length > 0 ? biz.staff : existing.staff,
            repairServices:
              biz.repairServices.length > 0 ? biz.repairServices : existing.repairServices,
          }
        : biz;

      if (existing && JSON.stringify(existing) === JSON.stringify(merged)) {
        return prev;
      }

      const next = { ...prev, [biz.profile.id]: merged };
      try {
        localStorage.setItem(STORAGE_WORKSPACES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const resetDemoData = () => {
    const fresh = createSeededWorkspaces();
    // Preserve custom user-registered businesses while resetting the 3 seeded demo businesses
    setWorkspaces((prev) => {
      const merged: Record<string, BusinessWorkspaceData> = { ...fresh };
      Object.entries(prev).forEach(([k, v]) => {
        if (!fresh[k]) merged[k] = v;
      });
      try {
        localStorage.setItem(STORAGE_WORKSPACES_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      return merged;
    });
  };

  const updateWorkspace = (
    businessId: string,
    updater: (biz: BusinessWorkspaceData) => BusinessWorkspaceData
  ) => {
    setWorkspaces((prev) => {
      const target = prev[businessId];
      if (!target) return prev;
      const updated = stripUndefined(updater(target));
      const next = { ...prev, [businessId]: updated };
      try {
        localStorage.setItem(STORAGE_WORKSPACES_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      if (isFirebaseConfigured && db) {
        queueMicrotask(() => {
          try {
            if (!db) return;
            setDoc(doc(db, 'businesses', businessId), updated)
              .then(() => setCloudSyncError(null))
              .catch((err) => setCloudSyncError(err?.message || 'Firestore write failed.'));
          } catch {
            // ignore
          }
        });
      }
      return next;
    });
  };

  const resolveCustomerRef = (customers: Customer[], phone: string) => {
    const cleanPhone = normalizePhone(phone);

    // 1. Check current business's customers first
    const existing = customers.find((c) => normalizePhone(c.phone) === cleanPhone);
    if (existing) {
      if (cleanPhone && !phoneDirectory[cleanPhone]) {
        const nextDir = { ...phoneDirectory, [cleanPhone]: existing.customerCode };
        setPhoneDirectory(nextDir);
        try {
          localStorage.setItem(STORAGE_PHONE_DIRECTORY_KEY, JSON.stringify(nextDir));
        } catch {
          // ignore
        }
      }
      return { id: existing.id, customerCode: existing.customerCode };
    }

    // 2. Check persistent phone directory + all workspaces so same phone ALWAYS keeps the exact same USR-XXXX ID
    let knownCode = cleanPhone ? phoneDirectory[cleanPhone] : undefined;
    if (!knownCode && cleanPhone) {
      for (const biz of Object.values(workspaces)) {
        const match = biz.customers.find((c) => normalizePhone(c.phone) === cleanPhone);
        if (match?.customerCode) {
          knownCode = match.customerCode;
          break;
        }
      }
    }

    if (knownCode) {
      if (cleanPhone && phoneDirectory[cleanPhone] !== knownCode) {
        const nextDir = { ...phoneDirectory, [cleanPhone]: knownCode };
        setPhoneDirectory(nextDir);
        try {
          localStorage.setItem(STORAGE_PHONE_DIRECTORY_KEY, JSON.stringify(nextDir));
        } catch {
          // ignore
        }
      }
      return {
        id: `cust-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        customerCode: knownCode,
      };
    }

    // 3. Brand-new phone: generate unique USR-XXXX and lock it in phoneDirectory permanently
    const allExistingCodes = new Set<string>([
      ...Object.values(phoneDirectory),
      ...customers.map((c) => c.customerCode),
    ]);
    Object.values(workspaces).forEach((biz) =>
      biz.customers.forEach((c) => {
        if (c.customerCode) allExistingCodes.add(c.customerCode);
      })
    );

    const newCode = generateCustomerCode([...allExistingCodes]);
    if (cleanPhone) {
      const nextDir = { ...phoneDirectory, [cleanPhone]: newCode };
      setPhoneDirectory(nextDir);
      try {
        localStorage.setItem(STORAGE_PHONE_DIRECTORY_KEY, JSON.stringify(nextDir));
      } catch {
        // ignore
      }
    }

    return {
      id: `cust-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      customerCode: newCode,
    };
  };

  const upsertCustomer = (
    customers: Customer[],
    name: string,
    phone: string,
    amountToAdd: number,
    summaryLine: string,
    address?: string,
    forcedRef?: { id: string; customerCode: string }
  ): Customer[] => {
    const cleanPhone = phone.trim();
    const cleanDigits = cleanPhone.replace(/\D/g, '').slice(-10);
    const idx = customers.findIndex(
      (c) => c.phone === cleanPhone || (cleanDigits && c.phone.replace(/\D/g, '').slice(-10) === cleanDigits)
    );
    const today = getTodayISO();
    if (idx >= 0) {
      const existing = customers[idx];
      const updated: Customer = {
        ...existing,
        name: name || existing.name,
        address: address || existing.address,
        totalSpent: existing.totalSpent + amountToAdd,
        visitsCount: existing.visitsCount + 1,
        lastVisit: today,
        historySummary: [summaryLine, ...existing.historySummary].slice(0, 8),
      };
      const copy = [...customers];
      copy[idx] = updated;
      return copy;
    }
    const ref = forcedRef || resolveCustomerRef(customers, cleanPhone);
    return [
      {
        id: ref.id,
        customerCode: ref.customerCode,
        name,
        phone: cleanPhone,
        address,
        totalSpent: amountToAdd,
        visitsCount: 1,
        lastVisit: today,
        historySummary: [summaryLine],
      },
      ...customers,
    ];
  };

  const updateStorefront = (
    businessId: string,
    storefront: Partial<StorefrontConfig>,
    profilePatch?: Partial<BusinessProfile>
  ) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      profile: {
        ...biz.profile,
        ...profilePatch,
        storefront: { ...biz.profile.storefront, ...storefront },
      },
    }));
  };

  const updateSubscriptionPlan = (
    businessId: string,
    plan: SubscriptionPlan,
    paymentMethod?: 'Free' | 'UPI' | 'Cash',
    note?: string
  ) => {
    const todayDate = getTodayISO();
    const renewDate = getDaysLaterISO(30);
    const amount = plan === 'premium' ? PREMIUM_PRICE_INR : 0;
    const method: 'Free' | 'UPI' | 'Cash' =
      paymentMethod || (plan === 'premium' ? 'UPI' : 'Free');

    updateWorkspace(businessId, (biz) => {
      const currentSub = getEffectiveSubscription(biz.profile);
      const entry = {
        id: `sub-${Date.now()}`,
        plan,
        amount,
        method,
        date: todayDate,
        note:
          note ||
          (plan === 'premium'
            ? `Upgraded to Premium (₹${PREMIUM_PRICE_INR}/month) via ${method}`
            : 'Switched to Freemium (₹0/month)'),
      };
      return {
        ...biz,
        profile: {
          ...biz.profile,
          subscription: {
            plan,
            monthlyPrice: amount,
            billingCycle: 'monthly',
            status: 'active',
            startedAt: todayDate,
            renewsAt: renewDate,
            paymentMethod: method,
            history: [entry, ...(currentSub.history || [])].slice(0, 12),
          },
        },
      };
    });
  };

  // --- Grocery Actions ---
  const addGroceryCategory = (businessId: string, name: string) => {
    if (!name.trim()) return;
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      groceryCategories: [
        ...biz.groceryCategories,
        { id: `cat-${Date.now()}`, name: name.trim() },
      ],
    }));
  };

  const addProduct = (businessId: string, product: Omit<GroceryProduct, 'id'>) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      products: [{ ...product, id: `prod-${Date.now()}` }, ...biz.products],
    }));
  };

  const updateProduct = (businessId: string, product: GroceryProduct) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      products: biz.products.map((p) => (p.id === product.id ? product : p)),
    }));
  };

  const deleteProduct = (businessId: string, productId: string) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      products: biz.products.filter((p) => p.id !== productId),
    }));
  };

  const createGroceryOrder = (
    businessId: string,
    orderInput: Omit<GroceryOrder, 'id' | 'orderNumber' | 'createdAt' | 'status' | 'stockDeducted'>
  ): GroceryOrder => {
    const currentBiz = workspaces[businessId];
    const custRef = resolveCustomerRef(currentBiz?.customers || [], orderInput.customerPhone);
    const newOrder: GroceryOrder = {
      ...orderInput,
      id: `ord-${Date.now()}`,
      orderNumber: generateOrderNumber(),
      customerId: custRef.id,
      customerCode: custRef.customerCode,
      createdAt: getTodayISO(),
      status: 'Pending',
      stockDeducted: false,
    };

    updateWorkspace(businessId, (biz) => {
      const updatedCustomers = upsertCustomer(
        biz.customers,
        newOrder.customerName,
        newOrder.customerPhone,
        newOrder.paymentStatus === 'Paid' ? newOrder.totalAmount : 0,
        `${newOrder.orderNumber} (₹${newOrder.totalAmount})`,
        newOrder.customerAddress,
        custRef
      );
      const newPayment: PaymentTransaction = {
        id: `pay-${Date.now()}`,
        invoiceNumber: generateInvoiceNumber(),
        referenceId: newOrder.orderNumber,
        customerName: newOrder.customerName,
        customerPhone: newOrder.customerPhone,
        description: `Grocery Order ${newOrder.orderNumber} (${newOrder.items.length} items)`,
        amount: newOrder.totalAmount,
        method: newOrder.paymentMethod,
        status: newOrder.paymentStatus,
        date: getTodayISO(),
      };
      return {
        ...biz,
        orders: [newOrder, ...biz.orders],
        customers: updatedCustomers,
        payments: [newPayment, ...biz.payments],
      };
    });

    return newOrder;
  };

  const updateOrderStatus = (businessId: string, orderId: string, status: OrderStatus) => {
    updateWorkspace(businessId, (biz) => {
      const order = biz.orders.find((o) => o.id === orderId);
      if (!order) return biz;

      const shouldDeductStock = status === 'Completed' && !order.stockDeducted;
      const shouldRestoreStock = status === 'Cancelled' && Boolean(order.stockDeducted);

      const updatedProducts = shouldDeductStock
        ? biz.products.map((prod) => {
            const orderedItem = order.items.find((i) => i.productId === prod.id);
            if (!orderedItem) return prod;
            return { ...prod, stock: Math.max(0, prod.stock - orderedItem.qty) };
          })
        : shouldRestoreStock
        ? biz.products.map((prod) => {
            const orderedItem = order.items.find((i) => i.productId === prod.id);
            if (!orderedItem) return prod;
            return { ...prod, stock: prod.stock + orderedItem.qty };
          })
        : biz.products;

      const markPaidNow = status === 'Completed' && order.paymentStatus !== 'Paid';

      const updatedOrders = biz.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              stockDeducted: shouldDeductStock
                ? true
                : shouldRestoreStock
                ? false
                : o.stockDeducted,
              paymentStatus: status === 'Completed' ? ('Paid' as const) : o.paymentStatus,
            }
          : o
      );

      const updatedPayments =
        status === 'Completed'
          ? biz.payments.map((p) =>
              p.referenceId === order.orderNumber ? { ...p, status: 'Paid' as const } : p
            )
          : status === 'Cancelled'
          ? biz.payments.filter((p) => p.referenceId !== order.orderNumber)
          : biz.payments;

      const updatedCustomers = markPaidNow
        ? biz.customers.map((c) =>
            c.phone === order.customerPhone
              ? { ...c, totalSpent: c.totalSpent + order.totalAmount }
              : c
          )
        : biz.customers;

      return {
        ...biz,
        products: updatedProducts,
        orders: updatedOrders,
        payments: updatedPayments,
        customers: updatedCustomers,
      };
    });
  };

  const addSupplier = (businessId: string, supplier: Omit<Supplier, 'id'>) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      suppliers: [{ ...supplier, id: `sup-${Date.now()}` }, ...biz.suppliers],
    }));
  };

  // --- Salon Actions ---
  const addSalonService = (businessId: string, service: Omit<SalonService, 'id'>) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      salonServices: [{ ...service, id: `srv-${Date.now()}` }, ...biz.salonServices],
    }));
  };

  const updateSalonService = (businessId: string, service: SalonService) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      salonServices: biz.salonServices.map((s) => (s.id === service.id ? service : s)),
    }));
  };

  const deleteSalonService = (businessId: string, serviceId: string) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      salonServices: biz.salonServices.filter((s) => s.id !== serviceId),
    }));
  };

  const addStaff = (businessId: string, member: Omit<SalonStaff, 'id'>) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      staff: [...biz.staff, { ...member, id: `stf-${Date.now()}` }],
    }));
  };

  const toggleStaffAvailability = (businessId: string, staffId: string) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      staff: biz.staff.map((m) => (m.id === staffId ? { ...m, available: !m.available } : m)),
    }));
  };

  const updateSalonWorkingHours = (
    businessId: string,
    hours: { start: string; end: string; holidays: string[] }
  ) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      salonWorkingHours: hours,
    }));
  };

  const checkSlotConflict = (
    businessId: string,
    date: string,
    timeSlot: string,
    durationMinutes: number,
    staffId?: string
  ): { conflict: boolean; reason?: string } => {
    const biz = workspaces[businessId];
    if (!biz) return { conflict: false };

    const holidays = biz.salonWorkingHours?.holidays || [];
    if (holidays.includes(date)) {
      return { conflict: true, reason: 'Salon is closed on this holiday date.' };
    }

    const reqStart = timeToMinutes(timeSlot);
    const reqEnd = reqStart + durationMinutes;

    const startStr = biz.salonWorkingHours?.start || '09:00';
    const endStr = biz.salonWorkingHours?.end || '21:00';
    const workStart = timeToMinutes(startStr);
    const workEnd = timeToMinutes(endStr);
    if (reqStart < workStart || reqEnd > workEnd) {
      return {
        conflict: true,
        reason: `Outside working hours (${startStr} - ${endStr}).`,
      };
    }

    const activeAppointments = (biz.appointments || []).filter(
      (a) =>
        a.date === date &&
        a.status !== 'Cancelled' &&
        a.status !== 'No Show' &&
        (staffId ? a.staffId === staffId : true)
    );

    if (staffId || (biz.staff || []).length === 0) {
      for (const apt of activeAppointments) {
        const aptStart = timeToMinutes(apt.timeSlot);
        const aptEnd = aptStart + apt.durationMinutes;
        if (reqStart < aptEnd && reqEnd > aptStart) {
          return {
            conflict: true,
            reason: `${apt.staffName} already has a booking from ${apt.timeSlot} (${apt.durationMinutes} mins).`,
          };
        }
      }
    }

    return { conflict: false };
  };

  const createAppointment: AppContextValue['createAppointment'] = (businessId, input) => {
    const biz = workspaces[businessId];
    if (!biz) return { ok: false, error: 'Business not found.' };

    const service = biz.salonServices.find((s) => s.id === input.serviceId);
    if (!service) return { ok: false, error: 'Selected service not found.' };

    // Auto-pick available staff if none specified (and handle salons with 0 staff added yet)
    const staffList = biz.staff || [];
    let chosenStaff = staffList.find((m) => m.id === input.staffId);
    if (!chosenStaff) {
      if (staffList.length === 0) {
        const conflictCheck = checkSlotConflict(
          businessId,
          input.date,
          input.timeSlot,
          service.durationMinutes
        );
        if (conflictCheck.conflict) {
          return { ok: false, error: conflictCheck.reason };
        }
        chosenStaff = {
          id: 'default-stylist',
          name: 'Salon Specialist',
          role: 'Stylist',
          phone: biz.profile.phone,
          available: true,
          workingHours: `${biz.salonWorkingHours?.start || '09:00'} - ${biz.salonWorkingHours?.end || '21:00'}`,
          offDays: [],
        };
      } else {
        chosenStaff = staffList.find(
          (m) =>
            m.available &&
            !checkSlotConflict(businessId, input.date, input.timeSlot, service.durationMinutes, m.id).conflict
        );
        if (!chosenStaff) {
          return {
            ok: false,
            error: 'No staff member is free at this time slot. Please pick another time.',
          };
        }
      }
    } else {
      if (!chosenStaff.available) {
        return { ok: false, error: `${chosenStaff.name} is currently unavailable.` };
      }
      const conflictCheck = checkSlotConflict(
        businessId,
        input.date,
        input.timeSlot,
        service.durationMinutes,
        chosenStaff.id
      );
      if (conflictCheck.conflict) {
        return { ok: false, error: conflictCheck.reason };
      }
    }

    const custRef = resolveCustomerRef(biz.customers || [], input.customerPhone);
    const appointment: SalonAppointment = {
      id: `apt-${Date.now()}`,
      bookingCode: generateBookingCode(),
      customerId: custRef.id,
      customerCode: custRef.customerCode,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      serviceId: service.id,
      serviceName: service.name,
      servicePrice: service.price,
      durationMinutes: service.durationMinutes,
      staffId: chosenStaff.id,
      staffName: chosenStaff.name,
      date: input.date,
      timeSlot: input.timeSlot,
      status: 'Confirmed',
      paymentMethod: input.paymentMethod || 'Pending',
      paymentStatus: 'Pending',
      createdAt: getTodayISO(),
    };

    updateWorkspace(businessId, (curr) => {
      const updatedCustomers = upsertCustomer(
        curr.customers || [],
        appointment.customerName,
        appointment.customerPhone,
        0,
        `${appointment.serviceName} (${appointment.date} ${appointment.timeSlot})`,
        undefined,
        custRef
      );
      const payment: PaymentTransaction = {
        id: `pay-${Date.now()}`,
        invoiceNumber: generateInvoiceNumber(),
        referenceId: appointment.bookingCode,
        customerName: appointment.customerName,
        customerPhone: appointment.customerPhone,
        description: `${appointment.serviceName} with ${appointment.staffName}`,
        amount: appointment.servicePrice,
        method: appointment.paymentMethod,
        status: 'Pending',
        date: appointment.date,
      };
      return {
        ...curr,
        appointments: [appointment, ...(curr.appointments || [])],
        customers: updatedCustomers,
        payments: [payment, ...(curr.payments || [])],
      };
    });

    return { ok: true, appointment };
  };

  const updateAppointmentStatus = (
    businessId: string,
    appointmentId: string,
    status: AppointmentStatus,
    delayMinutes?: number,
    delayNote?: string
  ) => {
    updateWorkspace(businessId, (biz) => {
      const target = biz.appointments.find((a) => a.id === appointmentId);
      if (!target) return biz;

      const updatedAppointments = biz.appointments.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              status,
              delayMinutes: delayMinutes !== undefined ? delayMinutes : a.delayMinutes,
              delayNote: delayNote !== undefined ? delayNote : a.delayNote,
              paymentStatus: status === 'Completed' ? ('Paid' as const) : a.paymentStatus,
              paymentMethod:
                status === 'Completed' && a.paymentMethod === 'Pending'
                  ? ('UPI' as const)
                  : a.paymentMethod,
            }
          : a
      );

      const updatedPayments =
        status === 'Completed'
          ? biz.payments.map((p) =>
              p.referenceId === target.bookingCode ? { ...p, status: 'Paid' as const } : p
            )
          : biz.payments;

      const updatedCustomers =
        status === 'Completed' && target.paymentStatus !== 'Paid'
          ? biz.customers.map((c) =>
              c.phone === target.customerPhone
                ? { ...c, totalSpent: c.totalSpent + target.servicePrice }
                : c
            )
          : biz.customers;

      return {
        ...biz,
        appointments: updatedAppointments,
        payments: updatedPayments,
        customers: updatedCustomers,
      };
    });
  };

  const lookupAppointment = (
    businessId: string,
    bookingOrUserId: string,
    phone: string
  ): SalonAppointment | undefined => {
    const biz = workspaces[businessId];
    if (!biz) return undefined;
    const cleanCode = bookingOrUserId.trim().toUpperCase();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    return (biz.appointments || []).find(
      (a) =>
        (a.bookingCode.toUpperCase() === cleanCode ||
          (a.customerCode && a.customerCode.toUpperCase() === cleanCode)) &&
        a.customerPhone.replace(/\D/g, '').slice(-10) === cleanPhone
    );
  };

  // --- Repair Actions ---
  const addRepairService = (businessId: string, service: Omit<RepairService, 'id'>) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      repairServices: [...biz.repairServices, { ...service, id: `rsrv-${Date.now()}` }],
    }));
  };

  const deleteRepairService = (businessId: string, serviceId: string) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      repairServices: biz.repairServices.filter((s) => s.id !== serviceId),
    }));
  };

  const createRepairJob: AppContextValue['createRepairJob'] = (businessId, input) => {
    const currentBiz = workspaces[businessId];
    const custRef = resolveCustomerRef(currentBiz?.customers || [], input.customerPhone);
    const newJob: RepairJob = {
      ...input,
      id: `rep-${Date.now()}`,
      repairId: generateRepairId(),
      customerId: custRef.id,
      customerCode: custRef.customerCode,
      status: 'Request Received',
      createdAt: getTodayISO(),
    };

    updateWorkspace(businessId, (biz) => {
      const updatedCustomers = upsertCustomer(
        biz.customers,
        newJob.customerName,
        newJob.customerPhone,
        0,
        `${newJob.repairId}: ${newJob.deviceName}`,
        undefined,
        custRef
      );
      const payment: PaymentTransaction = {
        id: `pay-${Date.now()}`,
        invoiceNumber: generateInvoiceNumber(),
        referenceId: newJob.repairId,
        customerName: newJob.customerName,
        customerPhone: newJob.customerPhone,
        description: `${newJob.deviceName} Repair (${newJob.repairId})`,
        amount: newJob.finalCost ?? newJob.estimatedCost,
        method: newJob.paymentMethod,
        status: newJob.paymentStatus,
        date: getTodayISO(),
      };
      return {
        ...biz,
        repairs: [newJob, ...biz.repairs],
        customers: updatedCustomers,
        payments: [payment, ...biz.payments],
      };
    });

    return newJob;
  };

  const updateRepairStatus = (
    businessId: string,
    id: string,
    status: RepairStatus,
    finalCost?: number,
    notes?: string
  ) => {
    updateWorkspace(businessId, (biz) => {
      const target = biz.repairs.find((r) => r.id === id);
      if (!target) return biz;

      const effectiveCost = finalCost !== undefined ? finalCost : target.finalCost ?? target.estimatedCost;
      const isPaid = status === 'Delivered';

      const updatedRepairs = biz.repairs.map((r) =>
        r.id === id
          ? {
              ...r,
              status,
              finalCost: effectiveCost,
              notes: notes !== undefined ? notes : r.notes,
              paymentStatus: isPaid ? ('Paid' as const) : r.paymentStatus,
              paymentMethod: isPaid && r.paymentMethod === 'Pending' ? ('UPI' as const) : r.paymentMethod,
            }
          : r
      );

      const updatedPayments = biz.payments.map((p) =>
        p.referenceId === target.repairId
          ? {
              ...p,
              amount: effectiveCost,
              status: isPaid ? ('Paid' as const) : p.status,
            }
          : p
      );

      const updatedCustomers =
        isPaid && target.paymentStatus !== 'Paid'
          ? biz.customers.map((c) =>
              c.phone === target.customerPhone
                ? { ...c, totalSpent: c.totalSpent + effectiveCost }
                : c
            )
          : biz.customers;

      return {
        ...biz,
        repairs: updatedRepairs,
        payments: updatedPayments,
        customers: updatedCustomers,
      };
    });
  };

  const lookupRepairStatus = (businessId: string, repairId: string, phone: string) => {
    const biz = workspaces[businessId];
    if (!biz) return undefined;
    const cleanId = repairId.trim().toUpperCase();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    return biz.repairs.find(
      (r) =>
        r.repairId.toUpperCase() === cleanId &&
        r.customerPhone.replace(/\D/g, '').slice(-10) === cleanPhone
    );
  };

  // --- Shared ---
  const addCustomer = (businessId: string, customer: Omit<Customer, 'id' | 'customerCode'>) => {
    const biz = workspaces[businessId];
    const ref = resolveCustomerRef(biz?.customers || [], customer.phone);
    updateWorkspace(businessId, (curr) => {
      const exists = curr.customers.some(
        (c) => normalizePhone(c.phone) === normalizePhone(customer.phone)
      );
      if (exists) return curr;
      return {
        ...curr,
        customers: [
          {
            ...customer,
            id: ref.id,
            customerCode: ref.customerCode,
          },
          ...curr.customers,
        ],
      };
    });
  };

  const markPaymentPaid = (businessId: string, paymentId: string, method: PaymentMethod) => {
    updateWorkspace(businessId, (biz) => {
      const targetPay = biz.payments.find((p) => p.id === paymentId);
      if (!targetPay || targetPay.status === 'Paid') return biz;

      return {
        ...biz,
        payments: biz.payments.map((p) =>
          p.id === paymentId ? { ...p, status: 'Paid', method } : p
        ),
        orders: biz.orders.map((o) =>
          o.orderNumber === targetPay.referenceId
            ? { ...o, paymentStatus: 'Paid', paymentMethod: method }
            : o
        ),
        appointments: biz.appointments.map((a) =>
          a.bookingCode === targetPay.referenceId
            ? { ...a, paymentStatus: 'Paid', paymentMethod: method }
            : a
        ),
        repairs: biz.repairs.map((r) =>
          r.repairId === targetPay.referenceId
            ? { ...r, paymentStatus: 'Paid', paymentMethod: method }
            : r
        ),
        customers: biz.customers.map((c) =>
          c.phone === targetPay.customerPhone
            ? { ...c, totalSpent: c.totalSpent + targetPay.amount }
            : c
        ),
      };
    });
  };

  const addPaymentRecord = (
    businessId: string,
    payment: Omit<PaymentTransaction, 'id' | 'invoiceNumber'>
  ) => {
    updateWorkspace(businessId, (biz) => ({
      ...biz,
      payments: [
        { ...payment, id: `pay-${Date.now()}`, invoiceNumber: generateInvoiceNumber() },
        ...biz.payments,
      ],
    }));
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        workspaces,
        activeBusiness,
        isFirebaseLive: isFirebaseConfigured,
        isFirestoreReady: isFirebaseConfigured && !cloudSyncError,
        cloudSyncError,
        login,
        signup,
        resetPassword,
        logout,
        loginDemo,
        registerBusiness,
        getBusinessBySlug,
        fetchBusinessBySlug,
        subscribeToBusiness,
        hydrateSharedBusiness,
        resetDemoData,
        updateStorefront,
        updateSubscriptionPlan,
        addGroceryCategory,
        addProduct,
        updateProduct,
        deleteProduct,
        createGroceryOrder,
        updateOrderStatus,
        addSupplier,
        addSalonService,
        updateSalonService,
        deleteSalonService,
        addStaff,
        toggleStaffAvailability,
        updateSalonWorkingHours,
        checkSlotConflict,
        createAppointment,
        updateAppointmentStatus,
        lookupAppointment,
        addRepairService,
        deleteRepairService,
        createRepairJob,
        updateRepairStatus,
        lookupRepairStatus,
        addCustomer,
        markPaymentPaid,
        addPaymentRecord,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
