export function customerApiUrl(endpoint) {
  const base = (window.CUSTOMER_API_URL || '').trim().replace(/\/+$/, '');
  const path = base.endsWith('/api') ? endpoint.replace(/^\/api(?=\/)/, '') : endpoint;
  return base + path;
}
