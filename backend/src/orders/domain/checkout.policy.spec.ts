import {
  calculateCheckoutTotal,
  CheckoutPolicyError,
  groupCheckoutItemsByMerchant,
  validateCheckoutItems,
  type CheckoutItem,
} from './checkout.policy';

describe('checkout domain policies', () => {
  const items: CheckoutItem[] = [
    {
      productId: 1,
      quantity: 3,
      product: {
        name: 'Rice',
        merchantId: 10,
        isActive: true,
        availableQuantity: 5,
        price: '0.10',
      },
    },
    {
      productId: 2,
      quantity: 1,
      product: {
        name: 'Oil',
        merchantId: 20,
        isActive: true,
        availableQuantity: 8,
        price: '1.20',
      },
    },
  ];

  it('calculates currency exactly to cents', () => {
    expect(calculateCheckoutTotal(items)).toBe('1.50');
  });

  it('groups checkout items by merchant without changing their order', () => {
    const grouped = groupCheckoutItemsByMerchant([items[0], items[1], { ...items[0], quantity: 2 }]);

    expect([...grouped.keys()]).toEqual([10, 20]);
    expect(grouped.get(10)?.map((item) => item.quantity)).toEqual([3, 2]);
  });

  it('rejects inactive products and quantities above available stock', () => {
    expect(() => validateCheckoutItems([{ ...items[0], product: { ...items[0].product, isActive: false } }]))
      .toThrow(CheckoutPolicyError);
    expect(() => validateCheckoutItems([{ ...items[0], quantity: 6 }]))
      .toThrow(CheckoutPolicyError);
  });
});
