package romm

type Server struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	URL      string `json:"url"`
	Username string `json:"username"`
	Password string `json:"password"`
	Token    string `json:"token,omitempty"`
}

type LoginResponse struct {
	AccessToken string `json:"access_token"`
	TokenType   string `json:"token_type"`
}

type Platform struct {
	ID       int    `json:"id"`
	Slug     string `json:"slug"`
	Name     string `json:"name"`
	FsSlug   string `json:"fs_slug"`
	RomCount int    `json:"rom_count"`
	LogoPath string `json:"logo_path,omitempty"`
}

type Rom struct {
	ID            int      `json:"id"`
	Name          string   `json:"name"`
	Slug          string   `json:"slug"`
	FsName        string   `json:"fs_name"`
	FsSizeBytes   int64    `json:"fs_size_bytes"`
	PlatformID    int      `json:"platform_id"`
	PlatformSlug  string   `json:"platform_slug"`
	PathCoverSmall *string  `json:"path_cover_small"`
	Summary       string   `json:"summary,omitempty"`
	Regions       []string `json:"regions,omitempty"`
}

type RomDetail struct {
	ID             int      `json:"id"`
	Name           string   `json:"name"`
	Slug           string   `json:"slug"`
	FsName         string   `json:"fs_name"`
	FsSizeBytes    int64    `json:"fs_size_bytes"`
	PlatformID     int      `json:"platform_id"`
	PlatformSlug   string   `json:"platform_slug"`
	PathCoverSmall *string  `json:"path_cover_small"`
	PathCoverLarge *string  `json:"path_cover_large"`
	Summary        *string  `json:"summary"`
	Regions        []string `json:"regions"`
	Languages      []string `json:"languages"`
	Tags           []string `json:"tags"`
	URLCover       *string  `json:"url_cover"`
}

type PaginatedRoms struct {
	Items  []Rom `json:"items"`
	Total  *int  `json:"total"`
	Limit  int   `json:"limit"`
	Offset int   `json:"offset"`
}
