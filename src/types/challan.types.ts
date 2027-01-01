export interface ChallanItem {
  id: string | null;
  challan_number: string | null;
  amount: number | null;
  display_amount: string | null;
  offence: string | null;
  date: string | null;
  location: string | null;
  status: string | null;
  payment_status: string | null;
  is_payable: boolean | null;
  court_name: string | null;
}

export interface ChallanSummary {
  registration_number: string;
  vehicle_make: string | null;
  vehicle_model: string | null;
  vehicle_type: string | null;
  pending_count: number;
  paid_count: number;
  total_pending_amount: number;
  total_online_amount: number;
  total_offline_amount: number;
  processing_status: string | null;
  is_processing: boolean;
  challans: ChallanItem[];
  no_data_message: string | null;
}

export interface ChallanLookupResult {
  registration_number: string;
  provider_status: number;
  summary: ChallanSummary;
  data: Record<string, unknown>;
}
