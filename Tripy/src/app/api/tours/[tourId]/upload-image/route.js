// src/app/api/tours/[tourId]/upload-image/route.js

import { NextResponse } from 'next/server';
import { withRole } from '@/lib/middleware/rbac';
import prisma from '@/lib/prisma';
import { supabase } from '@/lib/supabase';

// --- POST Handler ---
// @desc:   Upload a tour image
// @route:  POST /api/tours/[tourId]/upload-image
// @access: Private (AGENCY owner only)
async function uploadImage(request, context) {
  try {
    const { params } = context;
    const { tourId } = await params; // ✅ Await params in Next.js 15+
    const { user } = request; // ✅ Get user from request

    // 1. Check Ownership
    // Verify the tour exists and belongs to the logged-in agency.
    const tour = await prisma.tourPackage.findFirst({
      where: {
        id: tourId,
        agencyId: user.userId, // <-- OWNERSHIP CHECK!
      },
    });

    if (!tour) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Tour not found or you do not have permission.' },
      }, { status: 404 });
    }

    // 2. Get the file from the request
    const formData = await request.formData();
    const file = formData.get('image');

    if (!file) {
      return NextResponse.json({
        success: false, error: { code: 'BAD_REQUEST', message: 'No image file provided.' }
      }, { status: 400 });
    }

    // 3. Validate file type (basic check)
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({
        success: false, error: { code: 'BAD_REQUEST', message: 'Invalid file type. Only images are allowed.' }
      }, { status: 400 });
    }

    // 4. Create a unique file path for Supabase
    // We'll store images in a folder named after the tourId for organization.
    const fileExt = file.name.split('.').pop();
    const fileName = `${tourId}/${Date.now()}.${fileExt}`;

    // 5. Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('tours') // The bucket name you created
      .upload(fileName, file);

    if (uploadError) {
      console.error('Supabase upload error:', uploadError);
      throw new Error(uploadError.message);
    }

    // 6. Get the public URL of the uploaded file
    const { data: publicUrlData } = supabase.storage
      .from('tours')
      .getPublicUrl(fileName);
      
    const publicUrl = publicUrlData.publicUrl;

    // 7. Update the TourPackage's 'images' array in Prisma
    const updatedTour = await prisma.tourPackage.update({
      where: { id: tourId },
      data: {
        images: {
          push: publicUrl, // Add the new URL to the end of the array
        },
      },
    });

    // 8. Return success
    return NextResponse.json({
      success: true,
      message: 'Image uploaded successfully.',
      data: updatedTour, // Return the tour with the new images array
    }, { status: 200 });

  } catch (error) {
    console.error('Image upload error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to upload image.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handler ---
export const POST = withRole(['AGENCY'])(uploadImage);