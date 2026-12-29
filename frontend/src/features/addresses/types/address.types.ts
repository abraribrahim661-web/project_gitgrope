export interface CustomerAddress {
  addressId: number;
  customerId: number;
  addressDetails: string;
  createdDate: string;
  orderCount: number;
  isUsedInOrders: boolean;
}
