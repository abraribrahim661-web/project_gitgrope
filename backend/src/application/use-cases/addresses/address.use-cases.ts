import { AddressSnapshot } from '@domain/entities/address.entity';
import { IAddressRepository } from '@domain/repositories/address.repository.interface';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/app-errors';

function validateAddressDetails(details: string): string {
  const cleaned = typeof details === 'string' ? details.trim() : '';
  if (cleaned.length < 5) {
    throw new BadRequestError(
      'يجب أن يحتوي تفاصيل العنوان على 5 أحرف على الأقل.',
    );
  }
  if (cleaned.length > 500) {
    throw new BadRequestError('تفاصيل العنوان طويلة جدًا (الحد الأقصى 500 حرف).');
  }
  return cleaned;
}

export class ListCustomerAddressesUseCase {
  constructor(private readonly addressRepository: IAddressRepository) {}

  async execute(customerId: number): Promise<AddressSnapshot[]> {
    const addresses = await this.addressRepository.findByCustomerId(customerId);
    return addresses.map((address) => address.toSnapshot());
  }
}

export class GetAddressByIdUseCase {
  constructor(private readonly addressRepository: IAddressRepository) {}

  async execute(
    addressId: number,
    requesterId: number,
  ): Promise<AddressSnapshot> {
    const address = await this.addressRepository.findById(addressId);
    if (!address) {
      throw new NotFoundError('العنوان غير موجود.');
    }
    if (!address.isOwnedBy(requesterId)) {
      throw new ForbiddenError('ليس لديك صلاحية الوصول إلى هذا العنوان.');
    }
    return address.toSnapshot();
  }
}

export class CreateAddressUseCase {
  constructor(private readonly addressRepository: IAddressRepository) {}

  async execute(
    customerId: number,
    addressDetails: string,
  ): Promise<AddressSnapshot> {
    const cleaned = validateAddressDetails(addressDetails);
    const created = await this.addressRepository.create({
      customerId,
      addressDetails: cleaned,
    });
    return created.toSnapshot();
  }
}

export class UpdateAddressUseCase {
  constructor(private readonly addressRepository: IAddressRepository) {}

  async execute(
    addressId: number,
    requesterId: number,
    addressDetails: string,
  ): Promise<AddressSnapshot> {
    const cleaned = validateAddressDetails(addressDetails);
    const existing = await this.addressRepository.findById(addressId);
    if (!existing) {
      throw new NotFoundError('العنوان غير موجود.');
    }
    if (!existing.isOwnedBy(requesterId)) {
      throw new ForbiddenError('ليس لديك صلاحية تعديل هذا العنوان.');
    }
    if (existing.isUsedInOrders()) {
      throw new ConflictError(
        'لا يمكن تعديل عنوان مرتبط بطلب سابق للحفاظ على سجل الطلبات.',
      );
    }

    const updated = await this.addressRepository.update(addressId, cleaned);
    return updated.toSnapshot();
  }
}

export class DeleteAddressUseCase {
  constructor(private readonly addressRepository: IAddressRepository) {}

  async execute(addressId: number, requesterId: number): Promise<void> {
    const existing = await this.addressRepository.findById(addressId);
    if (!existing) {
      throw new NotFoundError('العنوان غير موجود.');
    }
    if (!existing.isOwnedBy(requesterId)) {
      throw new ForbiddenError('ليس لديك صلاحية حذف هذا العنوان.');
    }
    if (existing.isUsedInOrders()) {
      throw new ConflictError(
        'لا يمكن حذف عنوان مرتبط بطلب سابق للحفاظ على سجل الطلبات.',
      );
    }

    await this.addressRepository.delete(addressId);
  }
}
