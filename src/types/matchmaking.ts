export type MatchStatus = 'matching' | 'connected' | 'ended';

export type SignalType = 'offer' | 'answer' | 'ice_candidate' | 'hangup';

export type GenderOption =
  | 'male'
  | 'female'
  | 'non_binary'
  | 'prefer_not_to_say';

export interface ProfileRow {
  user_id: string;
  display_name: string;
  country_code: string;
  country_name: string;
  gender: GenderOption;
  created_at: string;
  updated_at: string;
}

export interface MatchRow {
  id: number;
  room_token: string;
  user1_id: string;
  user2_id: string;
  caller_id: string;
  matched_interests: string[];
  status: MatchStatus;
  created_at: string;
  connected_at: string | null;
  ended_at: string | null;
  ended_by: string | null;
  user1_name: string | null;
  user1_country_code: string | null;
  user1_country_name: string | null;
  user1_gender: GenderOption | null;
  user2_name: string | null;
  user2_country_code: string | null;
  user2_country_name: string | null;
  user2_gender: GenderOption | null;
}

export interface WebRtcSignalRow {
  id: number;
  match_id: number;
  sender_id: string;
  signal_type: SignalType;
  payload: RTCSessionDescriptionInit | RTCIceCandidateInit | Record<string, unknown>;
  created_at: string;
}

export type SessionPhase =
  | 'idle'
  | 'searching'
  | 'connecting'
  | 'connected'
  | 'ended';

export interface ChatMessage {
  id: string;
  sender: 'me' | 'stranger' | 'system';
  text: string;
  timestamp: number;
}
