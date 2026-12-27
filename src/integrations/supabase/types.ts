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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      balls: {
        Row: {
          ball_number: number
          batter: string
          batter_runs: number
          batting_team: string
          bowler: string
          bowling_team: string
          commentary: string
          created_at: string
          dismissed_player: string | null
          extra_runs: number
          extra_type: string | null
          id: string
          innings: number
          is_legal: boolean
          match_id: string
          over_number: number
          seq: number
          total_runs: number | null
          wicket: boolean
          wicket_type: string | null
        }
        ComputedFields: never
        Insert: {
          ball_number: number
          batter: string
          batter_runs?: number
          batting_team: string
          bowler: string
          bowling_team: string
          commentary?: string
          created_at?: string
          dismissed_player?: string | null
          extra_runs?: number
          extra_type?: string | null
          id?: string
          innings: number
          is_legal?: boolean
          match_id: string
          over_number: number
          seq?: number
          total_runs?: never
          wicket?: boolean
          wicket_type?: string | null
        }
        Update: {
          ball_number?: number
          batter?: string
          batter_runs?: number
          batting_team?: string
          bowler?: string
          bowling_team?: string
          commentary?: string
          created_at?: string
          dismissed_player?: string | null
          extra_runs?: number
          extra_type?: string | null
          id?: string
          innings?: number
          is_legal?: boolean
          match_id?: string
          over_number?: number
          seq?: number
          total_runs?: never
          wicket?: boolean
          wicket_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "balls_match_id_batting_team_batter_fkey"
            columns: ["match_id", "batting_team", "batter"]
            isOneToOne: false
            referencedRelation: "match_players"
            referencedColumns: ["match_id", "team", "name"]
          },
          {
            foreignKeyName: "balls_match_id_batting_team_dismissed_player_fkey"
            columns: ["match_id", "batting_team", "dismissed_player"]
            isOneToOne: false
            referencedRelation: "match_players"
            referencedColumns: ["match_id", "team", "name"]
          },
          {
            foreignKeyName: "balls_match_id_bowling_team_bowler_fkey"
            columns: ["match_id", "bowling_team", "bowler"]
            isOneToOne: false
            referencedRelation: "match_players"
            referencedColumns: ["match_id", "team", "name"]
          },
          {
            foreignKeyName: "balls_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "balls_match_id_innings_fkey"
            columns: ["match_id", "innings"]
            isOneToOne: false
            referencedRelation: "match_scorecards"
            referencedColumns: ["match_id", "innings"]
          },
        ]
      }
      chat_messages: {
        Row: {
          author_name: string
          body: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          match_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          match_id: string
          user_id: string
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          match_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reports: {
        Row: {
          created_at: string
          id: string
          message_id: string
          reason: string
          reporter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          reason?: string
          reporter_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          reason?: string
          reporter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      match_players: {
        Row: {
          balls_faced: number
          batting_order: number | null
          batting_runs: number
          bowling_legal_balls: number
          bowling_wickets: number
          dismissed: boolean
          fours: number
          id: string
          match_id: string
          name: string
          role: string
          runs_conceded: number
          sixes: number
          team: string
        }
        ComputedFields: never
        Insert: {
          balls_faced?: number
          batting_order?: number | null
          batting_runs?: number
          bowling_legal_balls?: number
          bowling_wickets?: number
          dismissed?: boolean
          fours?: number
          id?: string
          match_id: string
          name: string
          role: string
          runs_conceded?: number
          sixes?: number
          team: string
        }
        Update: {
          balls_faced?: number
          batting_order?: number | null
          batting_runs?: number
          bowling_legal_balls?: number
          bowling_wickets?: number
          dismissed?: boolean
          fours?: number
          id?: string
          match_id?: string
          name?: string
          role?: string
          runs_conceded?: number
          sixes?: number
          team?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_players_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_scorecards: {
        Row: {
          batting_team: string
          bowling_team: string
          innings: number
          legal_balls: number
          match_id: string
          overs: string | null
          run_rate: number | null
          total_runs: number
          updated_at: string
          wickets: number
        }
        ComputedFields: never
        Insert: {
          batting_team: string
          bowling_team: string
          innings: number
          legal_balls?: number
          match_id: string
          overs?: never
          run_rate?: never
          total_runs?: number
          updated_at?: string
          wickets?: number
        }
        Update: {
          batting_team?: string
          bowling_team?: string
          innings?: number
          legal_balls?: number
          match_id?: string
          overs?: never
          run_rate?: never
          total_runs?: number
          updated_at?: string
          wickets?: number
        }
        Relationships: [
          {
            foreignKeyName: "match_scorecards_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_simulators: {
        Row: {
          bowler: string | null
          bowler_over: number | null
          deliveries_generated: number
          generation: number
          innings: number | null
          last_delivery_at: string | null
          last_error: string | null
          match_id: string
          non_striker: string | null
          status: string
          striker: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          bowler?: string | null
          bowler_over?: number | null
          deliveries_generated?: number
          generation?: number
          innings?: number | null
          last_delivery_at?: string | null
          last_error?: string | null
          match_id: string
          non_striker?: string | null
          status?: string
          striker?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          bowler?: string | null
          bowler_over?: number | null
          deliveries_generated?: number
          generation?: number
          innings?: number | null
          last_delivery_at?: string | null
          last_error?: string | null
          match_id?: string
          non_striker?: string | null
          status?: string
          striker?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "match_simulators_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          batting_team: string
          bowling_team: string
          created_at: string
          current_innings: number
          id: string
          name: string
          status: string
          team1: string
          team2: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batting_team: string
          bowling_team: string
          created_at?: string
          current_innings?: number
          id: string
          name: string
          status?: string
          team1: string
          team2: string
          updated_at?: string
        }
        Update: {
          batting_team?: string
          bowling_team?: string
          created_at?: string
          current_innings?: number
          id?: string
          name?: string
          status?: string
          team1?: string
          team2?: string
          updated_at?: string
        }
        Relationships: []
      }
      predictions: {
        Row: {
          actual_runs: number | null
          bucket: string
          created_at: string
          id: string
          innings: number
          match_id: string
          over_number: number
          points: number
          settled_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actual_runs?: number | null
          bucket: string
          created_at?: string
          id?: string
          innings: number
          match_id: string
          over_number: number
          points?: number
          settled_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          actual_runs?: number | null
          bucket?: string
          created_at?: string
          id?: string
          innings?: number
          match_id?: string
          over_number?: number
          points?: number
          settled_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "predictions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          id: string
          name?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      control_cricket_simulator: {
        Args: { _action: string; _match_id: string }
        Returns: {
          bowler: string | null
          bowler_over: number | null
          deliveries_generated: number
          generation: number
          innings: number | null
          last_delivery_at: string | null
          last_error: string | null
          match_id: string
          non_striker: string | null
          status: string
          striker: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "match_simulators"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fan_display_name: { Args: { _user_id: string }; Returns: string }
      get_chat_messages: {
        Args: { _match_id: string }
        Returns: {
          author_name: string
          body: string
          created_at: string
          id: string
          is_mine: boolean
        }[]
      }
      get_chat_reports: {
        Args: Record<PropertyKey, never>
        Returns: {
          author_name: string
          body: string
          created_at: string
          latest_reason: string
          match_id: string
          message_id: string
          reports: number
        }[]
      }
      get_leaderboard: {
        Args: { _match_id?: string }
        Returns: {
          accuracy: number
          correct: number
          display_name: string
          is_me: boolean
          place: number
          points: number
          total: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      moderate_chat_message: {
        Args: { _message_id: string }
        Returns: undefined
      }
      next_cricket_batter: {
        Args: { _exclude: string[]; _match_id: string; _team: string }
        Returns: string
      }
      prediction_bucket: { Args: { _runs: number }; Returns: string }
      prediction_target: {
        Args: { _match_id: string }
        Returns: {
          innings: number
          over_number: number
        }[]
      }
      report_chat_message: {
        Args: { _message_id: string; _reason?: string }
        Returns: undefined
      }
      run_cricket_simulator_tick: {
        Args: { _generation: number; _match_id: string }
        Returns: string
      }
      send_chat_message: {
        Args: { _body: string; _match_id: string }
        Returns: string
      }
      submit_prediction: {
        Args: { _bucket: string; _match_id: string }
        Returns: {
          actual_runs: number | null
          bucket: string
          created_at: string
          id: string
          innings: number
          match_id: string
          over_number: number
          points: number
          settled_at: string | null
          status: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "predictions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "fan" | "admin"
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
      app_role: ["fan", "admin"],
    },
  },
} as const
