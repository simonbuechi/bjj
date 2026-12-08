export type TechniqueType = 'frame' | 'submission' | 'position' | 'escape' | 'guard pass' | 'sweep';

export interface Technique {
    id: string;
    name: string;
    description: string;
    type: TechniqueType;
    images: string[];
    videos?: string[];
    resources?: string[];
    connectedTechniques: string[]; // IDs of techniques this can lead to
}

export type BeltColor = 'white' | 'blue' | 'purple' | 'brown' | 'black';

export interface MarkedStatus {
    favorite?: boolean;
    learning?: boolean;
    toLearn?: boolean;
    skillLevel?: number; // 1-5
    notes?: string;
}

export interface UserProfile {
    uid: string;
    name: string;
    birthYear?: number;
    bjjExperience?: number; // in years
    trainingsPerWeek?: number; // 1-7
    giTraining?: boolean;
    noGiTraining?: boolean;
    belt: BeltColor;
    stripes: number; // 1-5
    notes: string;
    markedTechniques: Record<string, MarkedStatus>; // techniqueId -> status
    markedClips?: Record<string, MarkedStatus>; // clipId -> status
    libraryHistory?: LibraryWatchActivity[]; // Recent watch history log
}

export interface LibraryWatchActivity {
    id: string;
    clipId: string;
    title: string;
    series: string;
    module?: string;
    volume?: string;
    instructor: string;
    thumb?: string;
    duration?: number;
    watchedAt: string; // ISO string
}

export type SessionType = 'Regular class' | 'Private class' | 'Open mat' | 'Seminar' | 'Camp' | 'Competition';

export interface LibraryClip {
    id: string;
    title: string;
    short_desc: string;
    long_desc?: string;
    summary?: string;
    series: string;
    module: string;
    volume: string;
    vol_num: number;
    part_index: number;
    total_parts: number;
    family: string;
    action: string;
    start_pos: string;
    sub_position: string;
    end_pos: string;
    perspective: string;
    target: string;
    gi_nogi: string;
    difficulty: string;
    tags: string[];
    duration: number;
    cut_duration_sec?: number;
    cut_start_str?: string;
    cut_end_str?: string;
    cues?: string[];
    instructor: string;
    course?: string;
    video_title?: string;
    thumb: string;
    cdn_url: string;
}

export interface JournalEntry {
    id: string;
    userId: string;
    date: string; // ISO string
    time?: string;
    isGi?: boolean;
    length?: number; // in minutes
    sessionType?: SessionType;
    intensity?: number; // 1-5
    comment: string;
    techniqueIds: string[];
}
