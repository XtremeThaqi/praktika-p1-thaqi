function advertisementFormData(details, imageMode, image, photoId) {
  const body = new FormData()
  for (const [field, value] of Object.entries(details)) {
    // FormData only sends text, so true and false go as 1 and 0.
    if (field === 'is_active') body.set(field, value ? '1' : '0')
    else body.set(field, String(value ?? ''))
  }
  if (imageMode === 'upload') body.set('image', image)
  else body.set('business_image_id', photoId)
  return body
}

export function createAdvertisement(request, details, imageMode, image, photoId) {
  const body = advertisementFormData(details, imageMode, image, photoId)
  return request('/api/admin/advertisements', { method: 'POST', body })
}

// Sends the new image and the details in one request: both are saved, or nothing is.
export function saveAdvertisementEditWithImage(request, id, details, imageMode, image, photoId) {
  const body = advertisementFormData(details, imageMode, image, photoId)
  return request(`/api/admin/advertisements/${id}/image`, { method: 'POST', body })
}
