export const ROUTES = {
  root: '/',
  home: '/home',
  login: '/login',
  emailLogin: '/email-login',
  forgotPassword: '/forgot-password',
  otp: '/otp',
  businessSetup: '/business-setup',
  addCustomer: '/add-customer',
  customerDetails: '/customer/[customerId]',
  customerLedger: '/ledger/[customerId]',
  newTransaction: '/new-transaction',
  placeholder: '/placeholder',
} as const;
