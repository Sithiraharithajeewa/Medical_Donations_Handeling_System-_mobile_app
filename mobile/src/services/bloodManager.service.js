import { SERVICE_SCOPES } from '../constants/serviceScopes';
import { createHttpClient } from './http/client';

const bloodManagerClient = createHttpClient(SERVICE_SCOPES.BLOOD_MANAGER);

export const bloodManagerService = {
  getOverviewStats: () => bloodManagerClient.get('/blood-manager/overview/stats'),
  getPendingRequests: () => bloodManagerClient.get('/blood-manager/requests/pending'),
  getAllRequests: () => bloodManagerClient.get('/blood-manager/requests/all'),
  getRequestDetail: (id) => bloodManagerClient.get(`/blood-manager/requests/detail/${id}`),
  approveRequest: (id) => bloodManagerClient.put(`/blood-manager/requests/${id}/approve`, {}),
  publishRequest: (id) => bloodManagerClient.put(`/blood-manager/requests/${id}/publish`, {}),
  rejectRequest: (id, remarks) => bloodManagerClient.put(`/blood-manager/requests/${id}/reject`, { remarks }),
  allocateInventoryToRequest: (id, units) =>
    bloodManagerClient.post(`/blood-manager/requests/${id}/inventory`, { units }),
  getPendingAppointments: () => bloodManagerClient.get('/blood-manager/appointments/pending'),
  getAppointmentDetail: (id) => bloodManagerClient.get(`/blood-manager/appointments/detail/${id}`),
  getMatchedAppointments: () => bloodManagerClient.get('/blood-manager/appointments/matched'),
  getConfirmedAppointments: () => bloodManagerClient.get('/blood-manager/appointments/confirmed'),
  getCompletedAppointments: () => bloodManagerClient.get('/blood-manager/appointments/completed'),
  matchAppointment: (id, remarks = '') =>
    bloodManagerClient.put(`/blood-manager/appointments/${id}/match`, remarks ? { remarks } : {}),
  scheduleAppointment: (id, payload) =>
    bloodManagerClient.put(`/blood-manager/appointments/${id}/confirm`, payload),
  rejectAppointment: (id, reason = '') =>
    bloodManagerClient.put(`/blood-manager/appointments/${id}/reject`, reason ? { reason } : {}),
  completeAppointment: (id, payload) => bloodManagerClient.put(`/blood-manager/appointments/${id}/complete`, payload),
  getInventory: () => bloodManagerClient.get('/blood-manager/inventory'),
};
