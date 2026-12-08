export function generateCustomerCode(customerId: string) {
  return `CUS-${customerId.toUpperCase()}`;
}
