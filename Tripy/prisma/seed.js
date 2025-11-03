// Import the PrismaClient constructor from the @prisma/client node module.
const { PrismaClient } = require('@prisma/client');
// Import bcryptjs for password hashing
const bcrypt = require('bcryptjs');

// Instantiate PrismaClient.
const prisma = new PrismaClient();

// Define an async function to seed the database.
async function main() {
  console.log('Start seeding ...');

  // --- Clean up existing data ---
  // The order is important to avoid foreign key constraint errors!
  await prisma.tourPackageCategory.deleteMany();
  await prisma.bookingPayment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.tourItinerary.deleteMany();
  await prisma.tourInclusions.deleteMany();
  await prisma.tourPackage.deleteMany();
  await prisma.tourCategory.deleteMany();
  await prisma.adminProfile.deleteMany();
  await prisma.agencyProfile.deleteMany();
  await prisma.travelerProfile.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();
  console.log('Cleaned up previous data.');

  // --- Create Users ---
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create Admin User
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@tripy.com',
      password_hash: hashedPassword,
      role: 'ADMIN',
      profile: {
        create: {
          fullName: 'Admin User',
          adminProfile: { create: {} },
        },
      },
    },
    include: { profile: { include: { adminProfile: true } } },
  });
  console.log(`Created admin user: ${adminUser.email}`);

  // Create Agency Users
  const agency1 = await prisma.user.create({
    data: {
      email: 'agency1@tripy.com',
      password_hash: hashedPassword,
      role: 'AGENCY',
      profile: {
        create: {
          fullName: 'Sunny Travels',
          agencyProfile: {
            create: {
              companyName: 'Sunny Travels Co.',
              verificationStatus: 'VERIFIED',
            },
          },
        },
      },
    },
  });
  console.log(`Created agency user: ${agency1.email}`);

  // Create Traveler Users
  const traveler1 = await prisma.user.create({
    data: {
      email: 'traveler1@tripy.com',
      password_hash: hashedPassword,
      role: 'TRAVELER',
      profile: {
        create: {
          fullName: 'John Doe',
          travelerProfile: { create: {} },
        },
      },
    },
  });
  console.log(`Created traveler user: ${traveler1.email}`);

  // --- Create Tour Packages ---
  const tour1 = await prisma.tourPackage.create({
    data: {
      title: 'Amazing Beach Holiday',
      description: 'A relaxing week at the best beaches.',
      destination: 'Maldives',
      price: 1999.99,
      durationDays: 7,
      maxTravelers: 20,
      availableSlots: 20,
      startDate: new Date('2026-06-01'),
      endDate: new Date('2026-06-08'),
      status: 'PUBLISHED',
      images: ['image1.jpg', 'image2.jpg'],
      agencyId: agency1.id,
    },
  });
  console.log(`Created tour: ${tour1.title}`);

  // --- Create Bookings ---
  const booking1 = await prisma.booking.create({
    data: {
      numTravelers: 2,
      totalAmount: 3999.98,
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'COMPLETED',
      travelerId: traveler1.id,
      tourPackageId: tour1.id,
    },
  });
  console.log(`Created booking for ${traveler1.email} on tour ${tour1.title}`);

  console.log('Seeding finished.');
}

// Execute the main function, handle success or error.
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // Close the Prisma Client connection.
    await prisma.$disconnect();
  });