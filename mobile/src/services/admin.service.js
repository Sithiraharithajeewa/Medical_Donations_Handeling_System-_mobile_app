import { SERVICE_SCOPES } from '../constants/serviceScopes';
import { createHttpClient } from './http/client';

const adminClient = createHttpClient(SERVICE_SCOPES.ADMIN);

export const adminService = {
  getStats: () => adminClient.get('/admin/stats'),
  getUsers: () => adminClient.get('/admin/users'),
  getHospitals: () => adminClient.get('/admin/hospitals'),
  getRequests: () => adminClient.get('/admin/requests'),
  getDeletedDonors: () => adminClient.get('/admin/deleted-donors'),
  createHospital: (payload) => adminClient.post('/admin/hospitals', payload),
  createWorkspaceUser: (payload) => adminClient.post('/admin/workspace-users', payload),
  updateUserStatus: (userId, status) => adminClient.patch(`/admin/users/${userId}/status`, { status }),
  deleteUser: (userId) => adminClient.delete(`/admin/users/${userId}`),
  updateHospitalStatus: (hospitalId, status) => adminClient.patch(`/admin/hospitals/${hospitalId}/status`, { status }),
  deleteHospital: (hospitalId) => adminClient.delete(`/admin/hospitals/${hospitalId}`),
};
