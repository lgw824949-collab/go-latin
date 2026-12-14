export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ad_bookings: {
        Row: {
          admin_memo: string | null
          created_at: string
          ends_at: string
          event_id: string | null
          headline: string | null
          id: string
          image_url: string | null
          link_url: string | null
          organizer_id: string
          paid_amount_krw: number | null
          slot_id: string
          starts_at: string
          status: Database["public"]["Enums"]["ad_booking_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_memo?: string | null
          created_at?: string
          ends_at: string
          event_id?: string | null
          headline?: string | null
          id?: string
          image_url?: string | null
          link_url?: string | null
          organizer_id: string
          paid_amount_krw?: number | null
          slot_id: string
          starts_at: string
          status?: Database["public"]["Enums"]["ad_booking_status"]
          updated_at?: string
        }
        Update: {
          admin_memo?: string | null
          created_at?: string
          ends_at?: string
          event_id?: string | null
          headline?: string | null
          id?: string
          image_url?: string | null
          link_url?: string | null
          organizer_id?: string
          paid_amount_krw?: number | null
          slot_id?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["ad_booking_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_bookings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_bookings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_bookings_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_bookings_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_bookings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "ad_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_slots: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          label: string
          placement: string
          price_krw: number
          price_unit: string
          rank: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          label: string
          placement?: string
          price_krw?: number
          price_unit?: string
          rank: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          label?: string
          placement?: string
          price_krw?: number
          price_unit?: string
          rank?: number
          updated_at?: string
        }
        Relationships: []
      }
      admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      capitals: {
        Row: {
          city: string
          continent: Database["public"]["Enums"]["continent"]
          country: string
          id: string
          image: string
          iso2: string
          lat: number
          lng: number
          timezone: string
        }
        ComputedFields: never
        Insert: {
          city: string
          continent: Database["public"]["Enums"]["continent"]
          country: string
          id: string
          image: string
          iso2: string
          lat: number
          lng: number
          timezone: string
        }
        Update: {
          city?: string
          continent?: Database["public"]["Enums"]["continent"]
          country?: string
          id?: string
          image?: string
          iso2?: string
          lat?: number
          lng?: number
          timezone?: string
        }
        Relationships: []
      }
      crowd_reports: {
        Row: {
          headcount: number
          reported_at: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          headcount: number
          reported_at?: string
          venue_id: string
        }
        Update: {
          headcount?: number
          reported_at?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crowd_reports_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: true
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          city: string
          city_en: string | null
          competition: string | null
          continent: Database["public"]["Enums"]["continent_code"]
          country: string
          country_code: string
          country_en: string | null
          created_at: string
          dance_types: string[]
          date_label: string | null
          end_date: string
          id: string
          is_verified: boolean
          lat: number
          listing_status: Database["public"]["Enums"]["listing_status"]
          lng: number
          name: string
          needs_check: boolean
          note: string | null
          official_url: string | null
          organizer_id: string | null
          slug: string
          social_url: string | null
          source: string
          source_checked_at: string | null
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city: string
          city_en?: string | null
          competition?: string | null
          continent: Database["public"]["Enums"]["continent_code"]
          country: string
          country_code: string
          country_en?: string | null
          created_at?: string
          dance_types?: string[]
          date_label?: string | null
          end_date: string
          id?: string
          is_verified?: boolean
          lat: number
          listing_status?: Database["public"]["Enums"]["listing_status"]
          lng: number
          name: string
          needs_check?: boolean
          note?: string | null
          official_url?: string | null
          organizer_id?: string | null
          slug: string
          social_url?: string | null
          source?: string
          source_checked_at?: string | null
          start_date: string
          updated_at?: string
        }
        Update: {
          city?: string
          city_en?: string | null
          competition?: string | null
          continent?: Database["public"]["Enums"]["continent_code"]
          country?: string
          country_code?: string
          country_en?: string | null
          created_at?: string
          dance_types?: string[]
          date_label?: string | null
          end_date?: string
          id?: string
          is_verified?: boolean
          lat?: number
          listing_status?: Database["public"]["Enums"]["listing_status"]
          lng?: number
          name?: string
          needs_check?: boolean
          note?: string | null
          official_url?: string | null
          organizer_id?: string | null
          slug?: string
          social_url?: string | null
          source?: string
          source_checked_at?: string | null
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      organizers: {
        Row: {
          contact_email: string | null
          created_at: string
          description: string | null
          id: string
          instagram_url: string | null
          is_verified: boolean
          logo_url: string | null
          name: string
          slug: string
          updated_at: string
          user_id: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          created_at?: string
          description?: string | null
          id?: string
          instagram_url?: string | null
          is_verified?: boolean
          logo_url?: string | null
          name: string
          slug: string
          updated_at?: string
          user_id?: string | null
          website_url?: string | null
        }
        Update: {
          contact_email?: string | null
          created_at?: string
          description?: string | null
          id?: string
          instagram_url?: string | null
          is_verified?: boolean
          logo_url?: string | null
          name?: string
          slug?: string
          updated_at?: string
          user_id?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      simple_parties: {
        Row: {
          capital_id: string
          created_at: string
          genre: string
          id: string
          poster_url: string
          sns_url: string
          starts_at: string
          venue_id: string | null
          venue_name: string
        }
        ComputedFields: never
        Insert: {
          capital_id: string
          created_at?: string
          genre: string
          id?: string
          poster_url: string
          sns_url: string
          starts_at: string
          venue_id?: string | null
          venue_name: string
        }
        Update: {
          capital_id?: string
          created_at?: string
          genre?: string
          id?: string
          poster_url?: string
          sns_url?: string
          starts_at?: string
          venue_id?: string | null
          venue_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "simple_parties_capital_id_fkey"
            columns: ["capital_id"]
            isOneToOne: false
            referencedRelation: "capitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simple_parties_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_dances: {
        Row: {
          dance: Database["public"]["Enums"]["dance"]
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          dance: Database["public"]["Enums"]["dance"]
          venue_id: string
        }
        Update: {
          dance?: Database["public"]["Enums"]["dance"]
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_dances_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_hours: {
        Row: {
          closes: string | null
          hours_text: string
          is_closed: boolean | null
          opens: string | null
          venue_id: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          closes?: string | null
          hours_text: string
          is_closed?: boolean | null
          opens?: string | null
          venue_id: string
          weekday: number
        }
        Update: {
          closes?: string | null
          hours_text?: string
          is_closed?: boolean | null
          opens?: string | null
          venue_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "venue_hours_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_night_dances: {
        Row: {
          dance: Database["public"]["Enums"]["dance"]
          venue_id: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          dance: Database["public"]["Enums"]["dance"]
          venue_id: string
          weekday: number
        }
        Update: {
          dance?: Database["public"]["Enums"]["dance"]
          venue_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "venue_night_dances_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_sources: {
        Row: {
          checked_at: string | null
          kind: Database["public"]["Enums"]["source_kind"]
          url: string | null
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          kind: Database["public"]["Enums"]["source_kind"]
          url?: string | null
          venue_id: string
        }
        Update: {
          checked_at?: string | null
          kind?: Database["public"]["Enums"]["source_kind"]
          url?: string | null
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_sources_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venues: {
        Row: {
          address: string | null
          capital_id: string
          confidence: Database["public"]["Enums"]["confidence"] | null
          id: string
          instagram_url: string | null
          latitude: number | null
          longitude: number | null
          maps_url: string | null
          name: string
          phone: string | null
          source: string | null
          source_checked: string | null
          source_note: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["venue_status"]
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          capital_id: string
          confidence?: Database["public"]["Enums"]["confidence"] | null
          id?: string
          instagram_url?: string | null
          latitude?: number | null
          longitude?: number | null
          maps_url?: string | null
          name: string
          phone?: string | null
          source?: string | null
          source_checked?: string | null
          source_note?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["venue_status"]
          website?: string | null
        }
        Update: {
          address?: string | null
          capital_id?: string
          confidence?: Database["public"]["Enums"]["confidence"] | null
          id?: string
          instagram_url?: string | null
          latitude?: number | null
          longitude?: number | null
          maps_url?: string | null
          name?: string
          phone?: string | null
          source?: string | null
          source_checked?: string | null
          source_note?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["venue_status"]
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "venues_capital_id_fkey"
            columns: ["capital_id"]
            isOneToOne: false
            referencedRelation: "capitals"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      events_public: {
        Row: {
          city: string | null
          city_en: string | null
          competition: string | null
          continent: Database["public"]["Enums"]["continent_code"] | null
          country: string | null
          country_code: string | null
          country_en: string | null
          created_at: string | null
          dance_types: string[] | null
          date_label: string | null
          end_date: string | null
          id: string | null
          is_verified: boolean | null
          lat: number | null
          listing_status: Database["public"]["Enums"]["listing_status"] | null
          lng: number | null
          name: string | null
          needs_check: boolean | null
          note: string | null
          official_url: string | null
          organizer_id: string | null
          slug: string | null
          social_url: string | null
          source: string | null
          source_checked_at: string | null
          start_date: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          city_en?: string | null
          competition?: string | null
          continent?: Database["public"]["Enums"]["continent_code"] | null
          country?: string | null
          country_code?: string | null
          country_en?: string | null
          created_at?: string | null
          dance_types?: string[] | null
          date_label?: string | null
          end_date?: string | null
          id?: string | null
          is_verified?: boolean | null
          lat?: number | null
          listing_status?: Database["public"]["Enums"]["listing_status"] | null
          lng?: number | null
          name?: string | null
          needs_check?: boolean | null
          note?: string | null
          official_url?: string | null
          organizer_id?: string | null
          slug?: string | null
          social_url?: string | null
          source?: string | null
          source_checked_at?: string | null
          start_date?: string | null
          status?: never
          updated_at?: string | null
        }
        Update: {
          city?: string | null
          city_en?: string | null
          competition?: string | null
          continent?: Database["public"]["Enums"]["continent_code"] | null
          country?: string | null
          country_code?: string | null
          country_en?: string | null
          created_at?: string | null
          dance_types?: string[] | null
          date_label?: string | null
          end_date?: string | null
          id?: string | null
          is_verified?: boolean | null
          lat?: number | null
          listing_status?: Database["public"]["Enums"]["listing_status"] | null
          lng?: number | null
          name?: string | null
          needs_check?: boolean | null
          note?: string | null
          official_url?: string | null
          organizer_id?: string | null
          slug?: string | null
          social_url?: string | null
          source?: string | null
          source_checked_at?: string | null
          start_date?: string | null
          status?: never
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      organizers_public: {
        Row: {
          description: string | null
          id: string | null
          instagram_url: string | null
          is_verified: boolean | null
          logo_url: string | null
          name: string | null
          slug: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string | null
          instagram_url?: string | null
          is_verified?: boolean | null
          logo_url?: string | null
          name?: string | null
          slug?: string | null
          website_url?: string | null
        }
        Update: {
          description?: string | null
          id?: string | null
          instagram_url?: string | null
          is_verified?: boolean | null
          logo_url?: string | null
          name?: string | null
          slug?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      delete_simple_party: { Args: { party_id: string }; Returns: string }
      get_active_ads: {
        Args: { p_placement?: string }
        Returns: {
          booking_id: string
          city: string
          country: string
          date_label: string
          event_name: string
          event_slug: string
          headline: string
          image_url: string
          link_url: string
          rank: number
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_go_latin_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      save_admin_bar: { Args: { payload: Json }; Returns: string }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      submit_simple_party: { Args: { payload: Json }; Returns: string }
      update_simple_party: {
        Args: { party_id: string; payload: Json }
        Returns: string
      }
    }
    Enums: {
      ad_booking_status: "pending" | "approved" | "rejected" | "cancelled"
      confidence: "confirmed" | "likely" | "unconfirmed"
      continent:
        | "asia"
        | "europe"
        | "africa"
        | "north_america"
        | "south_america"
        | "oceania"
      continent_code:
        | "asia"
        | "europe"
        | "north_america"
        | "south_america"
        | "oceania"
        | "africa"
      dance: "bachata" | "kizomba" | "salsa"
      listing_status: "draft" | "pending" | "published" | "hidden"
      source_kind:
        | "google_maps"
        | "instagram"
        | "website"
        | "local"
        | "friend"
        | "other"
      venue_status:
        | "planned"
        | "operating"
        | "permanently_closed"
        | "temporarily_closed"
        | "unknown"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      ad_booking_status: ["pending", "approved", "rejected", "cancelled"],
      confidence: ["confirmed", "likely", "unconfirmed"],
      continent: [
        "asia",
        "europe",
        "africa",
        "north_america",
        "south_america",
        "oceania",
      ],
      continent_code: [
        "asia",
        "europe",
        "north_america",
        "south_america",
        "oceania",
        "africa",
      ],
      dance: ["bachata", "kizomba", "salsa"],
      listing_status: ["draft", "pending", "published", "hidden"],
      source_kind: [
        "google_maps",
        "instagram",
        "website",
        "local",
        "friend",
        "other",
      ],
      venue_status: [
        "planned",
        "operating",
        "permanently_closed",
        "temporarily_closed",
        "unknown",
      ],
    },
  },
} as const
