import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/api.types';
import type { VehicleNumberDetails } from '@/types/vehicleLookup.types';

export const getVehicleNumberDetails = async (
  registrationNumber: string,
): Promise<VehicleNumberDetails> =>
  (
    await api.get<ApiResponse<VehicleNumberDetails>>(
      `/vehicle-lookup/number/${encodeURIComponent(registrationNumber)}`,
    )
  ).data.data;
