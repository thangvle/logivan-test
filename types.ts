export interface Delivery {
  id: number;
  pickup_location_id: number;
  dropoff_location_id: number;
  pickup_date: string;
  dropoff_date: string;
  weight: number;
  weight_unit: string;
  broker_company: {
    name: string;
  };
}

export interface VATInvoice {
  id: number;
  invoice_identifier: string;
  truck_plate: string;
  location_id: number;
  dropoff_location_id: number;
  metadata: {
    "(Date)": string;
    "Release Date": string;
    "(Customer's name)": string;
    "(Ship No.; Truck No.)": string;
  };
  sku_data: {
    net_weight: number;
  };
}

export interface DataStructure {
  data: {
    deliveries: Delivery[];
    vat_invoices: VATInvoice[];
  };
}
