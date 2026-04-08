import { SERVICE_SCOPES } from '../constants/serviceScopes';
import { createHttpClient } from './http/client';

const itemManagerClient = createHttpClient(SERVICE_SCOPES.ITEM_MANAGER);

export const itemManagerService = {
  getStats: () => itemManagerClient.get('/manager/stats'),
  getPendingRequests: () => itemManagerClient.get('/manager/requests'),
  getRequestDetail: (id) => itemManagerClient.get(`/manager/requests/detail/${id}`),
  approveRequest: (id, payload = {}) => itemManagerClient.put(`/manager/requests/${id}/approve`, payload),
  rejectRequest: (id, remarks) => itemManagerClient.put(`/manager/requests/${id}/reject`, { remarks }),
  getActiveFulfillmentRequests: () => itemManagerClient.get('/manager/requests/fulfillment/active'),
  getCompletedFulfillmentRequests: () => itemManagerClient.get('/manager/requests/fulfillment/history'),
  getMatchingInventory: (id) => itemManagerClient.get(`/manager/requests/${id}/matching-inventory`),
  fulfillFromInventory: (id, payload) => itemManagerClient.put(`/manager/requests/${id}/fulfill-from-inventory`, payload),
  getPendingItemDonations: () => itemManagerClient.get('/manager/item-donations/pending'),
  getActiveItemDonations: () => itemManagerClient.get('/manager/item-donations/active'),
  getCompletedItemDonations: () => itemManagerClient.get('/manager/item-donations/completed'),
  getItemDonationDetail: (id) => itemManagerClient.get(`/manager/item-donations/detail/${id}`),
  approveItemDonation: (id, payload = {}) => itemManagerClient.put(`/manager/item-donations/${id}/approve`, payload),
  rejectItemDonation: (id, rejectionReason) =>
    itemManagerClient.put(`/manager/item-donations/${id}/reject`, { rejectionReason }),
  receiveItemDonation: (id, payload) => itemManagerClient.put(`/manager/item-donations/${id}/receive`, payload),
  finalizeItemDonation: (id, payload = {}) => itemManagerClient.put(`/manager/item-donations/${id}/finalize`, payload),
  getInventorySummary: () => itemManagerClient.get('/manager/inventory/summary'),
};
