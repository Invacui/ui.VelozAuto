import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/api.types';
import type { ChallanLookupResult } from '@/types/challan.types';

export const getChallanDetails = async (
  registrationNumber: string,
): Promise<ChallanLookupResult> =>
  (
    await api.get<ApiResponse<ChallanLookupResult>>(
      `/challan/number/${encodeURIComponent(registrationNumber)}`,
    )
  ).data.data;
