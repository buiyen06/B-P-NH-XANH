export type MenuCategory = "Món chính" | "Combo" | "Khai vị" | "Đồ uống";

export type MenuStatus = "available" | "out_of_stock";

export interface MenuItem {
  item_code: string;
  item_name: string;
  category: MenuCategory;
  price_vnd: number;
  branch_phone: string;
  status: MenuStatus;
  image_url: string;
  description: string;
}

export type BookingStatus = "new" | "confirmed" | "cancelled";

export interface BookingRecord {
  id: number;
  booking_code: string;
  customer_name: string;
  phone: string;
  guest_count: number;
  booking_time: string;
  note: string;
  status: BookingStatus;
  booking_date_vn: string;
  created_at: string;
}

export interface BookingFormPayload {
  customer_name: string;
  phone: string;
  guest_count: number;
  booking_time: string;
  note: string;
}
