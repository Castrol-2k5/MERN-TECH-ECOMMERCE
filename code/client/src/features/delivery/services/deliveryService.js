import client from '../../../services/axiosClient.js';

export const deliveryService = {
  list(tab, params, isShipper) {
    const endpoint = tab === 'ready' ? '/deliveries/ready-orders' : '/deliveries';
    return Promise.all([
      client.get(endpoint, { params }),
      isShipper ? null : client.get('/deliveries/shippers', { params: { branchId: params.branchId } })
    ]);
  },
  perform(action, row, body) {
    if (['assign', 'reassign'].includes(action)) return client.post('/deliveries/assign', body);
    if (action === 'refund') return client.patch('/orders/' + row.orderId + '/refund-cancelled', body);
    return client.patch('/deliveries/' + row._id + '/' + action, body);
  }
};
