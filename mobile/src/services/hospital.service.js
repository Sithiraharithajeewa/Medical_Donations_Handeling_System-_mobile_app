import { SERVICE_SCOPES } from '../constants/serviceScopes';
import { createHttpClient } from './http/client';

const hospitalClient = createHttpClient(SERVICE_SCOPES.HOSPITAL);

export const hospitalService = {
  getHospital: () => hospitalClient.get('/hospital/my-hospital'),
  getMyRequests: (params = {}) => hospitalClient.get('/hospital/requests/my', { params }),
  getRequestDetail: (id) => hospitalClient.get(`/hospital/requests/detail/${id}`),
  getUrgentRequests: () => hospitalClient.get('/hospital/requests/urgent'),
  getReceivedFunds: () => hospitalClient.get('/hospital/funds/received'),
  getItemMaster: () => hospitalClient.get('/hospital/item-master'),
  getBrands: (itemMasterId) => hospitalClient.get(`/hospital/item-master/${itemMasterId}/brands`),
  createRequest: (payload) => hospitalClient.post('/hospital/requests', payload),
  updateRequest: (id, payload) => hospitalClient.put(`/hospital/requests/${id}`, payload),
  cancelRequest: (id, remarks) => hospitalClient.put(`/hospital/requests/${id}/cancel`, { remarks }),
  addRemarks: (id, remarks) => hospitalClient.patch(`/hospital/requests/${id}/remarks`, { remarks }),
  getUpcomingBookings: () => hospitalClient.get('/hospital/bookings/upcoming'),
};
