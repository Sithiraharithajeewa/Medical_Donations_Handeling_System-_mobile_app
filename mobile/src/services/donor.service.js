import { SERVICE_SCOPES } from '../constants/serviceScopes';
import { createHttpClient } from './http/client';

const donorClient = createHttpClient(SERVICE_SCOPES.DONOR);

export const donorService = {
  getProfile: () => donorClient.get('/donor/profile'),
  updateProfile: (payload) => donorClient.put('/donor/profile', payload),
  changePassword: (payload) => donorClient.put('/donor/profile/password', payload),
  getOverviewStats: () => donorClient.get('/donor/stats/overview'),
  getApprovedRequests: () => donorClient.get('/donor/requests'),
  getRequestById: (id) => donorClient.get(`/donor/requests/${id}`),
  getHospitals: () => donorClient.get('/donor/hospitals/active'),
  getAppointments: () => donorClient.get('/donor/appointments'),
  getAppointmentBookInfo: (requestId, options = {}) =>
    donorClient.get('/donor/appointments/book-info', {
      params: {
        ...(requestId ? { requestId } : {}),
        ...(options.autoEmergency ? { autoEmergency: true } : {}),
      },
    }),
  createAppointment: (payload) => donorClient.post('/donor/appointments', payload),
  donateFund: (payload) => donorClient.post('/donor/donations/fund', payload),
  getFundHistory: () => donorClient.get('/donor/donations/fund/history'),
  donateItem: (payload) => donorClient.post('/donor/donations/item', payload),
  getItemHistory: () => donorClient.get('/donor/donations/item/history'),
  getItemMaster: () => donorClient.get('/donor/item-master'),
  getUrgentItemRequests: () => donorClient.get('/donor/donations/item/urgent-requests'),
  getBloodHistory: () => donorClient.get('/donor/donations/blood/history'),
  getNotifications: () => donorClient.get('/donor/notifications'),
  markNotificationRead: (id) => donorClient.patch(`/donor/notifications/${id}/read`, {}),
  getMyDonations: () => donorClient.get('/donor/my-donations'),
};
