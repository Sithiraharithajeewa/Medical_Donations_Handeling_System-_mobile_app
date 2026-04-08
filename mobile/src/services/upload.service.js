import { SERVICE_SCOPES } from '../constants/serviceScopes';
import { createHttpClient } from './http/client';

const uploadClient = createHttpClient(SERVICE_SCOPES.UPLOAD);

function appendAsset(formData, asset) {
  formData.append('file', {
    uri: asset.uri,
    name: asset.name || `upload-${Date.now()}`,
    type: asset.mimeType || 'application/octet-stream',
  });
}

export const uploadService = {
  async uploadPaymentSlip(asset) {
    const formData = new FormData();
    appendAsset(formData, asset);
    return uploadClient.post('/upload/payment-slip', formData);
  },
  async uploadItemAsset(asset, kind = 'images') {
    const formData = new FormData();
    appendAsset(formData, asset);
    formData.append('kind', kind);
    return uploadClient.post('/upload/item-asset', formData);
  },
  async uploadProfilePhoto(asset) {
    const formData = new FormData();
    appendAsset(formData, asset);
    return uploadClient.post('/upload/profile-photo', formData);
  },
};
