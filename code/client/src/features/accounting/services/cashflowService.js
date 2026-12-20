import client from '../../../services/axiosClient.js';

export const cashflowService = {
  list: (params) => client.get('/cashflow', { params }),
  deposit: (payload) => client.post('/cashflow/deposits', payload)
};
