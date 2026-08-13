export interface Expense {
  id: string;
  date: string;
  category: string;
  emoji: string;
  description: string;
  amount: number;
  currency: string;
}

export interface Memory {
  id: string;
  category: string;
  fact: string;
}

export interface FlightOption {
  airline: string;
  flight_number: string;
  stops: string;
  duration: string;
  price: number;
  departure?: string;
  destination?: string;
}

export interface HotelOption {
  name: string;
  area: string;
  price: number;
  rating: number;
  description: string;
}

export interface ItineraryActivity {
  time?: string;
  name?: string;
  location?: string;
  notes?: string;
}

export interface ItineraryDay {
  day?: number;
  date?: string;
  title?: string;
  location?: string;
  activities?: ItineraryActivity[];
}

export interface Message {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
  flight_options?: FlightOption[];
  hotel_options?: HotelOption[];
  itinerary?: ItineraryDay[];
}

export interface ChatSession {
  id: string;
  title: string;
  timestamp: string;
  messages: Message[];
}
