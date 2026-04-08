import { SERVICE_SCOPES } from '../constants/serviceScopes';
import { createHttpClient } from './http/client';

const fundManagerClient = createHttpClient(SERVICE_SCOPES.FUND_MANAGER);

export const fundManagerService = {
  getStats: () => fundManagerClient.get('/fund-manager/stats'),
  getAllFunds: () => fundManagerClient.get('/fund-manager/funds'),
  getPendingFunds: () => fundManagerClient.get('/fund-manager/funds/pending'),
  getFundsByStatus: (status) => fundManagerClient.get(`/fund-manager/funds/status/${status}`),
  verifyFund: (id, remarks = '') =>
    fundManagerClient.put(`/fund-manager/funds/${id}/verify`, null, {
      params: remarks ? { remarks } : undefined,
    }),
  rejectFund: (id, remarks = '') =>
    fundManagerClient.put(`/fund-manager/funds/${id}/reject`, null, {
      params: remarks ? { remarks } : undefined,
    }),
  getProfile: () => fundManagerClient.get('/fund-manager/profile'),
};
