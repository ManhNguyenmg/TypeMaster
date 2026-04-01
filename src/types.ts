export interface Competition {
  id: string;
  title: string;
  author?: string;
  authorAvatar?: string;
  words: number;
  timeLimit: string;
  language: string;
  players: string;
  entry: string;
  status: 'Live Now' | 'High Stakes' | 'Casual';
}

export interface Submission {
  id: string;
  title: string;
  author: string;
  language: string;
  date: string;
  words: number;
  complexity: 'Low' | 'Medium' | 'High';
  content: string;
}

export interface LeaderboardEntry {
  rank: number;
  user: string;
  avatar: string;
  wpm: number;
  accuracy: number;
  language: string;
  date: string;
}
