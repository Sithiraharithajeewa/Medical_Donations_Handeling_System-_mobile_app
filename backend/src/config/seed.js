const bcrypt = require('bcryptjs');

const ROLES = require('../constants/roles');
const User = require('../modules/users/users.model');
const Hospital = require('../modules/hospitals/hospitals.model');
const Request = require('../modules/hospitalRequests/hospitalRequests.model');
const ItemCatalog = require('../modules/inventory/inventoryCatalog.model');
const InventoryStock = require('../modules/inventory/inventoryStock.model');
const BloodInventory = require('../modules/inventory/bloodInventory.model');
const Notification = require('../modules/notifications/notifications.model');
const BloodAppointment = require('../modules/bloodAppointments/bloodAppointments.model');
const ItemDonation = require('../modules/itemDonations/itemDonations.model');
const FundDonation = require('../modules/fundDonations/fundDonations.model');

const DEFAULT_PASSWORDS = Object.freeze({
  admin: 'Admin@12345',
  hospital: 'Hospital@12345',
  itemManager: 'Item@12345',
  bloodManager: 'Blood@12345',
  fundManager: 'Fund@12345',
  donor: 'Donor@12345',
});

async function ensureUser({
  email,
  username,
  fullName,
  roles,
  password,
  hospitalId = null,
  phoneNumber = '',
  bloodGroup = null,
  isBloodDonor = false,
  department = '',
  designation = '',
}) {
  const normalizedEmail = email.toLowerCase();
  let user = await User.findOne({
    $or: [
      { email: normalizedEmail },
      { username },
    ],
  });

  if (user) {
    user.email = normalizedEmail;
    user.username = username;
    user.fullName = fullName;
    user.roles = roles;
    user.phoneNumber = phoneNumber;
    user.bloodGroup = bloodGroup;
    user.isBloodDonor = isBloodDonor;
    user.department = department;
    user.designation = designation;
    user.status = 'ACTIVE';
    user.hospitalId = hospitalId || null;
    user.passwordHash = await bcrypt.hash(password, 10);
    await user.save();

    return user;
  }

  user = await User.create({
    email: normalizedEmail,
    username,
    passwordHash: await bcrypt.hash(password, 10),
    fullName,
    phoneNumber,
    bloodGroup,
    isBloodDonor,
    department,
    designation,
    roles,
    status: 'ACTIVE',
    hospitalId,
  });

  return user;
}

async function seedCatalog() {
  const items = [
    {
      itemName: 'Surgical Gloves',
      itemCode: 'SUP-GLV-001',
      category: 'Medical Supplies',
      unit: 'Box',
      brands: ['LatexCare', 'SafeTouch'],
    },
    {
      itemName: 'Face Masks',
      itemCode: 'SUP-MSK-002',
      category: 'Medical Supplies',
      unit: 'Pack',
      brands: ['PureGuard', 'ShieldPro'],
    },
    {
      itemName: 'Infusion Pump',
      itemCode: 'EQP-INF-003',
      category: 'Medical Equipment',
      unit: 'Unit',
      brands: ['MedFlow', 'CarePulse'],
    },
  ];

  for (const item of items) {
    // eslint-disable-next-line no-await-in-loop
    await ItemCatalog.findOneAndUpdate(
      { itemCode: item.itemCode },
      item,
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
}

async function seedInventoryStock(catalogItems) {
  const stockEntries = [
    {
      itemCode: 'SUP-GLV-001',
      quantityAvailable: 12,
      brand: 'LatexCare',
      locationLabel: 'Central Inventory',
    },
    {
      itemCode: 'SUP-MSK-002',
      quantityAvailable: 15,
      brand: 'ShieldPro',
      locationLabel: 'Central Inventory',
    },
    {
      itemCode: 'EQP-INF-003',
      quantityAvailable: 1,
      brand: 'MedFlow',
      locationLabel: 'Equipment Storage',
    },
  ];

  for (const entry of stockEntries) {
    const catalogItem = catalogItems.find((item) => item.itemCode === entry.itemCode);
    if (!catalogItem) {
      // eslint-disable-next-line no-continue
      continue;
    }

    // eslint-disable-next-line no-await-in-loop
    await InventoryStock.findOneAndUpdate(
      {
        itemCode: catalogItem.itemCode,
        brand: entry.brand,
        locationLabel: entry.locationLabel,
      },
      {
        itemMasterId: catalogItem._id,
        itemName: catalogItem.itemName,
        itemCode: catalogItem.itemCode,
        itemCategory: catalogItem.category,
        unit: catalogItem.unit,
        quantityAvailable: entry.quantityAvailable,
        brand: entry.brand,
        locationLabel: entry.locationLabel,
        sourceType: 'SEED',
        active: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
}

async function seedBloodInventory() {
  const entries = [
    { bloodGroup: 'O+', availableUnits: 2, notes: 'Seeded available stock for emergency matching.' },
    { bloodGroup: 'A+', availableUnits: 1, notes: 'Seeded available stock for routine scheduling.' },
  ];

  for (const entry of entries) {
    // eslint-disable-next-line no-await-in-loop
    await BloodInventory.findOneAndUpdate(
      { bloodGroup: entry.bloodGroup },
      {
        availableUnits: entry.availableUnits,
        reservedUnits: 0,
        sourceType: 'SEED',
        notes: entry.notes,
        lastDonationAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
}

async function seedPlatformData() {
  const hospital = await Hospital.findOneAndUpdate(
    { email: 'support@centralcare.lk' },
    {
      name: 'Central Care Hospital',
      email: 'support@centralcare.lk',
      phoneNumber: '0112345678',
      address: '12 Wellness Avenue',
      city: 'Colombo',
      bankName: 'Bank of Ceylon',
      accountName: 'Central Care Hospital',
      accountNumber: '1234567890',
      branchName: 'Colombo Main',
      status: 'ACTIVE',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const adminUser = await ensureUser({
    email: 'admin@helio.com',
    username: 'admin',
    fullName: 'System Admin',
    roles: [ROLES.ADMIN],
    password: DEFAULT_PASSWORDS.admin,
    hospitalId: hospital._id,
    department: 'Administration',
    designation: 'Platform Administrator',
  });

  const hospitalUser = await ensureUser({
    email: 'hospital@gmail.com',
    username: 'hospital.user',
    fullName: 'Hospital Coordinator',
    roles: [ROLES.HOSPITAL_USER],
    password: DEFAULT_PASSWORDS.hospital,
    hospitalId: hospital._id,
    department: 'Operations',
    designation: 'Hospital Coordinator',
  });

  const itemManager = await ensureUser({
    email: 'itemmanager@gmail.com',
    username: 'item.manager',
    fullName: 'Item Manager',
    roles: [ROLES.ITEM_MANAGER],
    password: DEFAULT_PASSWORDS.itemManager,
    department: 'Inventory',
    designation: 'Item Manager',
  });

  const bloodManager = await ensureUser({
    email: 'bloodmanager@gmail.com',
    username: 'blood.manager',
    fullName: 'Blood Manager',
    roles: [ROLES.BLOOD_MANAGER],
    password: DEFAULT_PASSWORDS.bloodManager,
    department: 'Blood Bank',
    designation: 'Blood Manager',
  });

  const fundManager = await ensureUser({
    email: 'fundmanager@gmail.com',
    username: 'fund.manager',
    fullName: 'Fund Manager',
    roles: [ROLES.FUND_MANAGER],
    password: DEFAULT_PASSWORDS.fundManager,
    department: 'Finance',
    designation: 'Fund Manager',
  });

  const donor = await ensureUser({
    email: 'donor@gmail.com',
    username: 'donor.user',
    fullName: 'Demo Donor',
    roles: [ROLES.DONOR],
    password: DEFAULT_PASSWORDS.donor,
    phoneNumber: '0712345678',
    bloodGroup: 'O+',
    isBloodDonor: true,
  });

  await seedCatalog();

  const catalogItems = await ItemCatalog.find({ active: true }).sort({ itemName: 1 }).lean();
  await seedInventoryStock(catalogItems);
  await seedBloodInventory();
  const gloveItem = catalogItems.find((item) => item.itemCode === 'SUP-GLV-001');

  const bloodRequest = await Request.findOneAndUpdate(
    { hospitalName: hospital.name, requestType: 'BLOOD', description: /Emergency O\+/i },
    {
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      createdByUserId: hospitalUser._id,
      requestType: 'BLOOD',
      bloodGroup: 'O+',
      quantity: 4,
      unit: 'units',
      priority: 'EMERGENCY',
      isUrgent: true,
      description: 'Emergency O+ blood needed for surgery support.',
      requiredDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      status: 'PENDING',
      fulfilledUnits: 0,
      matchedUnits: 0,
      remainingUnits: 4,
      availableInInventory: 2,
      fulfillmentStatus: 'AWAITING_REVIEW',
      editableUntil: new Date(Date.now() + 30 * 60 * 1000),
      remarks: 'Created from Mongo bootstrap sample.',
      modificationMessage: 'Urgent request requires review.',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const itemRequest = await Request.findOneAndUpdate(
    { hospitalName: hospital.name, requestType: 'ITEM', itemName: 'Surgical Gloves' },
    {
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      createdByUserId: hospitalUser._id,
      requestType: 'ITEM',
      itemMasterId: gloveItem?._id || null,
      itemName: 'Surgical Gloves',
      itemCode: gloveItem?.itemCode || 'SUP-GLV-001',
      itemCategory: 'Medical Supplies',
      preferredBrand: 'LatexCare',
      authorizedPersonName: 'Hospital Coordinator',
      authorizedPersonProfession: 'Procurement Officer',
      authorizedPersonPhone: '0112345678',
      quantity: 20,
      unit: 'Box',
      priority: 'MEDIUM',
      isUrgent: false,
      description: 'Routine restock for the surgical ward.',
      requiredDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      status: 'PENDING',
      fulfilledUnits: 0,
      matchedUnits: 0,
      remainingUnits: 20,
      availableInInventory: 5,
      fulfillmentStatus: 'AWAITING_REVIEW',
      editableUntil: new Date(Date.now() + 30 * 60 * 1000),
      remarks: 'Created from Mongo bootstrap sample.',
      modificationMessage: 'Waiting for item manager review.',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  await BloodAppointment.findOneAndUpdate(
    { donorId: donor._id, hospitalRequestId: bloodRequest._id, status: 'PENDING' },
    {
      donorId: donor._id,
      donorName: donor.fullName,
      donorEmail: donor.email,
      donorBloodGroup: donor.bloodGroup,
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      hospitalRequestId: bloodRequest._id,
      requestedBloodGroup: bloodRequest.bloodGroup,
      donationType: 'EMERGENCY',
      appointmentDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
      timeSlot: 'MORNING',
      contactNumber: donor.phoneNumber,
      fullName: donor.fullName,
      gender: 'Female',
      weightKg: 58,
      eligibilityConfirmed: true,
      plannedUnits: 1,
      status: 'APPLIED',
      remarks: 'Demo emergency booking awaiting confirmation.',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  await ItemDonation.findOneAndUpdate(
    { donorId: donor._id, itemName: 'Face Masks', status: 'PENDING' },
    {
      donorId: donor._id,
      donorName: donor.fullName,
      donorEmail: donor.email,
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      assignedHospitalName: hospital.name,
      hospitalRequestId: itemRequest._id,
      donationPurpose: 'URGENT_HOSPITAL_REQUEST',
      itemType: 'SUPPLY',
      itemName: 'Face Masks',
      itemCode: 'SUP-MSK-002',
      itemCategory: 'Medical Supplies',
      brand: 'ShieldPro',
      quantity: 8,
      unit: 'Pack',
      preferredDonationMethod: 'DROP_OFF',
      preferredDate: '2026-04-06',
      preferredTime: 'Morning',
      safeForMedicalUse: true,
      unusedItems: true,
      declarationAccepted: true,
      description: 'Donation for urgent outpatient support.',
      workflowStage: 'PENDING_REVIEW',
      status: 'PENDING',
      isEmergencyItem: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  await FundDonation.findOneAndUpdate(
    { donorId: donor._id, paymentReference: 'FTX-2026-001' },
    {
      donorId: donor._id,
      donorName: donor.fullName,
      donorEmail: donor.email,
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      donationPurpose: 'DIRECT_HOSPITAL_SUPPORT',
      amount: 5000,
      paymentMethod: 'Online Banking',
      paymentReference: 'FTX-2026-001',
      transactionId: 'FTX-2026-001',
      paymentDate: new Date(),
      bankName: 'Bank of Ceylon',
      branchName: 'Colombo Main',
      accountHolderName: donor.fullName,
      paymentSlipUrl: 'https://example.com/payment-proof/demo-slip.png',
      remarks: 'Demo pending fund donation.',
      reviewNote: '',
      status: 'PENDING_VERIFICATION',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const notifications = [
    {
      userId: donor._id,
      type: 'urgent',
      message: 'An urgent O+ blood request is waiting for donors.',
    },
    {
      userId: hospitalUser._id,
      type: 'request',
      message: 'Your hospital request queue is now available in the MERN mobile app.',
    },
    {
      userId: adminUser._id,
      type: 'alert',
      message: 'Admin overview is ready with Mongo-backed counts and request alerts.',
    },
    {
      userId: itemManager._id,
      type: 'queue',
      message: 'One item request and one donor item donation are waiting for review.',
    },
    {
      userId: bloodManager._id,
      type: 'urgent',
      message: 'A pending emergency blood request needs review.',
    },
    {
      userId: fundManager._id,
      type: 'queue',
      message: 'A pending fund donation is waiting for verification.',
    },
  ];

  for (const entry of notifications) {
    // eslint-disable-next-line no-await-in-loop
    await Notification.findOneAndUpdate(
      { userId: entry.userId, message: entry.message },
      entry,
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
}

module.exports = seedPlatformData;
