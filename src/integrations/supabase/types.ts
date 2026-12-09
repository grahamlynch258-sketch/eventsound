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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      about_images: {
        Row: {
          alt: string
          created_at: string | null
          id: string
          image_url: string
          sort_order: number | null
        }
        Insert: {
          alt: string
          created_at?: string | null
          id?: string
          image_url: string
          sort_order?: number | null
        }
        Update: {
          alt?: string
          created_at?: string | null
          id?: string
          image_url?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      blog_images: {
        Row: {
          ai_description: string | null
          alt_text: string
          article_relevance: number | null
          blog_post_id: string
          caption: string | null
          created_at: string
          drive_file_id: string | null
          equipment_visible: string[]
          event_type: string | null
          hero_suitability: number | null
          id: string
          image_subject: string | null
          is_featured: boolean
          original_filename: string
          position: number
          possible_use: string | null
          storage_url: string
        }
        Insert: {
          ai_description?: string | null
          alt_text?: string
          article_relevance?: number | null
          blog_post_id: string
          caption?: string | null
          created_at?: string
          drive_file_id?: string | null
          equipment_visible?: string[]
          event_type?: string | null
          hero_suitability?: number | null
          id?: string
          image_subject?: string | null
          is_featured?: boolean
          original_filename: string
          position?: number
          possible_use?: string | null
          storage_url: string
        }
        Update: {
          ai_description?: string | null
          alt_text?: string
          article_relevance?: number | null
          blog_post_id?: string
          caption?: string | null
          created_at?: string
          drive_file_id?: string | null
          equipment_visible?: string[]
          event_type?: string | null
          hero_suitability?: number | null
          id?: string
          image_subject?: string | null
          is_featured?: boolean
          original_filename?: string
          position?: number
          possible_use?: string | null
          storage_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_images_blog_post_id_fkey"
            columns: ["blog_post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          author: string
          canonical_url: string | null
          category: string | null
          content: string
          created_at: string
          excerpt: string
          featured_image_alt: string | null
          featured_image_url: string | null
          id: string
          image_folder_id: string | null
          image_request_text: string | null
          internal_link_targets: Json
          meta_description: string | null
          meta_title: string | null
          noindex: boolean
          og_image_url: string | null
          primary_keyword: string | null
          published_at: string | null
          rejection_reason: string | null
          schema_json: Json | null
          seo_brief: Json
          slug: string
          sort_order: number
          status: Database["public"]["Enums"]["blog_post_status"]
          tags: string[]
          title: string
          topic: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          author?: string
          canonical_url?: string | null
          category?: string | null
          content?: string
          created_at?: string
          excerpt?: string
          featured_image_alt?: string | null
          featured_image_url?: string | null
          id?: string
          image_folder_id?: string | null
          image_request_text?: string | null
          internal_link_targets?: Json
          meta_description?: string | null
          meta_title?: string | null
          noindex?: boolean
          og_image_url?: string | null
          primary_keyword?: string | null
          published_at?: string | null
          rejection_reason?: string | null
          schema_json?: Json | null
          seo_brief?: Json
          slug: string
          sort_order?: number
          status?: Database["public"]["Enums"]["blog_post_status"]
          tags?: string[]
          title: string
          topic: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          author?: string
          canonical_url?: string | null
          category?: string | null
          content?: string
          created_at?: string
          excerpt?: string
          featured_image_alt?: string | null
          featured_image_url?: string | null
          id?: string
          image_folder_id?: string | null
          image_request_text?: string | null
          internal_link_targets?: Json
          meta_description?: string | null
          meta_title?: string | null
          noindex?: boolean
          og_image_url?: string | null
          primary_keyword?: string | null
          published_at?: string | null
          rejection_reason?: string | null
          schema_json?: Json | null
          seo_brief?: Json
          slug?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["blog_post_status"]
          tags?: string[]
          title?: string
          topic?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          image_url: string
          is_active: boolean
          link: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          is_active?: boolean
          link?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          link?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      case_studies: {
        Row: {
          body_content: string
          canonical_url: string | null
          category: string | null
          client_name: string | null
          created_at: string
          event_date: string | null
          excerpt: string
          featured_image_alt: string | null
          featured_image_url: string | null
          id: string
          is_published: boolean
          location: string | null
          meta_description: string | null
          meta_title: string | null
          noindex: boolean
          og_image_url: string | null
          published_at: string | null
          services_used: string[]
          slug: string
          tags: string[]
          title: string
          updated_at: string
        }
        Insert: {
          body_content?: string
          canonical_url?: string | null
          category?: string | null
          client_name?: string | null
          created_at?: string
          event_date?: string | null
          excerpt?: string
          featured_image_alt?: string | null
          featured_image_url?: string | null
          id?: string
          is_published?: boolean
          location?: string | null
          meta_description?: string | null
          meta_title?: string | null
          noindex?: boolean
          og_image_url?: string | null
          published_at?: string | null
          services_used?: string[]
          slug: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          body_content?: string
          canonical_url?: string | null
          category?: string | null
          client_name?: string | null
          created_at?: string
          event_date?: string | null
          excerpt?: string
          featured_image_alt?: string | null
          featured_image_url?: string | null
          id?: string
          is_published?: boolean
          location?: string | null
          meta_description?: string | null
          meta_title?: string | null
          noindex?: boolean
          og_image_url?: string | null
          published_at?: string | null
          services_used?: string[]
          slug?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      gallery_items: {
        Row: {
          alt_text: string | null
          category: string
          created_at: string | null
          id: string
          image_url: string
          is_published: boolean | null
          sort_order: number | null
          caption: string | null
          event_name: string | null
          height: number | null
          location: string | null
          services: string[]
          taken_on: string | null
          width: number | null
          title: string
        }
        Insert: {
          alt_text?: string | null
          category: string
          created_at?: string | null
          id?: string
          image_url: string
          is_published?: boolean | null
          sort_order?: number | null
          caption?: string | null
          event_name?: string | null
          height?: number | null
          location?: string | null
          services?: string[]
          taken_on?: string | null
          width?: number | null
          title: string
        }
        Update: {
          alt_text?: string | null
          category?: string
          created_at?: string | null
          id?: string
          image_url?: string
          is_published?: boolean | null
          sort_order?: number | null
          caption?: string | null
          event_name?: string | null
          height?: number | null
          location?: string | null
          services?: string[]
          taken_on?: string | null
          width?: number | null
          title?: string
        }
        Relationships: []
      }
      library_images: {
        Row: {
          alt_text: string | null
          category: string
          created_at: string
          file_name: string
          height: number | null
          id: string
          image_url: string
          is_active: boolean
          sort_order: number
          updated_at: string
          width: number | null
        }
        Insert: {
          alt_text?: string | null
          category: string
          created_at?: string
          file_name: string
          height?: number | null
          id?: string
          image_url: string
          is_active?: boolean
          sort_order?: number
          updated_at?: string
          width?: number | null
        }
        Update: {
          alt_text?: string | null
          category?: string
          created_at?: string
          file_name?: string
          height?: number | null
          id?: string
          image_url?: string
          is_active?: boolean
          sort_order?: number
          updated_at?: string
          width?: number | null
        }
        Relationships: []
      }
      page_seo: {
        Row: {
          canonical_url: string | null
          created_at: string | null
          meta_description: string | null
          meta_title: string | null
          noindex: boolean | null
          og_description: string | null
          og_image_url: string | null
          og_title: string | null
          path: string
          updated_at: string | null
        }
        Insert: {
          canonical_url?: string | null
          created_at?: string | null
          meta_description?: string | null
          meta_title?: string | null
          noindex?: boolean | null
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          path: string
          updated_at?: string | null
        }
        Update: {
          canonical_url?: string | null
          created_at?: string | null
          meta_description?: string | null
          meta_title?: string | null
          noindex?: boolean | null
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          path?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      quote_submissions: {
        Row: {
          audience_size: string | null
          budget_range: string | null
          company: string | null
          created_at: string
          details: Json
          email: string
          email_sent: boolean | null
          event_date: string | null
          event_type: string | null
          id: string
          message: string | null
          name: string
          phone: string | null
          services: string[] | null
          status: string
          updated_at: string
          venue: string | null
        }
        Insert: {
          audience_size?: string | null
          budget_range?: string | null
          company?: string | null
          created_at?: string
          details?: Json
          email: string
          email_sent?: boolean | null
          event_date?: string | null
          event_type?: string | null
          id?: string
          message?: string | null
          name: string
          phone?: string | null
          services?: string[] | null
          status?: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          audience_size?: string | null
          budget_range?: string | null
          company?: string | null
          created_at?: string
          details?: Json
          email?: string
          email_sent?: boolean | null
          event_date?: string | null
          event_type?: string | null
          id?: string
          message?: string | null
          name?: string
          phone?: string | null
          services?: string[] | null
          status?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: []
      }
      service_page_images: {
        Row: {
          id: string
          page_slug: string
          slot_id: string
          slot_label: string
          image_url: string | null
          alt_text: string | null
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          page_slug: string
          slot_id: string
          slot_label: string
          image_url?: string | null
          alt_text?: string | null
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          page_slug?: string
          slot_id?: string
          slot_label?: string
          image_url?: string | null
          alt_text?: string | null
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_sections: {
        Row: {
          id: string
          service_key: string
          image_url: string
          file_name: string
          alt_text: string
          title_attr: string | null
          caption: string | null
          section_heading: string | null
          section_description: string | null
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          service_key: string
          image_url: string
          file_name: string
          alt_text: string
          title_attr?: string | null
          caption?: string | null
          section_heading?: string | null
          section_description?: string | null
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          service_key?: string
          image_url?: string
          file_name?: string
          alt_text?: string
          title_attr?: string | null
          caption?: string | null
          section_heading?: string | null
          section_description?: string | null
          sort_order?: number
          created_at?: string
        }
        Relationships: []
      }
      site_content: {
        Row: {
          alignment: string
          bg_color: string | null
          bg_opacity: number | null
          created_at: string
          font_color: string | null
          font_family: string | null
          font_size: number | null
          font_weight: string
          id: string
          key: string
          offset_x: number | null
          offset_y: number | null
          page: string
          section: string
          updated_at: string
          value: string
        }
        Insert: {
          alignment?: string
          bg_color?: string | null
          bg_opacity?: number | null
          created_at?: string
          font_color?: string | null
          font_family?: string | null
          font_size?: number | null
          font_weight?: string
          id?: string
          key: string
          offset_x?: number | null
          offset_y?: number | null
          page: string
          section: string
          updated_at?: string
          value: string
        }
        Update: {
          alignment?: string
          bg_color?: string | null
          bg_opacity?: number | null
          created_at?: string
          font_color?: string | null
          font_family?: string | null
          font_size?: number | null
          font_weight?: string
          id?: string
          key?: string
          offset_x?: number | null
          offset_y?: number | null
          page?: string
          section?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      site_images: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          image_url: string
          key: string
          page: string
          section: string
          updated_at: string
        }
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url: string
          key: string
          page: string
          section: string
          updated_at?: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url?: string
          key?: string
          page?: string
          section?: string
          updated_at?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          client_name: string
          client_role: string | null
          company: string | null
          created_at: string
          id: string
          is_featured: boolean | null
          quote: string
          rating: number | null
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          client_name: string
          client_role?: string | null
          company?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean | null
          quote: string
          rating?: number | null
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          client_name?: string
          client_role?: string | null
          company?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean | null
          quote?: string
          rating?: number | null
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_blog_post: {
        Args: { _approved_by?: string; _post_id: string }
        Returns: Database["public"]["Tables"]["blog_posts"]["Row"]
      }
      mark_quote_email: {
        Args: { p_id: string; p_sent: boolean }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      reject_blog_post: {
        Args: { _post_id: string; _reason?: string }
        Returns: Database["public"]["Tables"]["blog_posts"]["Row"]
      }
    }
    Enums: {
      app_role: "admin" | "user"
      blog_post_status:
        | "idea"
        | "researching"
        | "awaiting_images"
        | "building"
        | "awaiting_approval"
        | "published"
        | "rejected"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
      blog_post_status: [
        "idea",
        "researching",
        "awaiting_images",
        "building",
        "awaiting_approval",
        "published",
        "rejected",
      ],
    },
  },
} as const
