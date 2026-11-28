package model

type ProductColor struct {
	Name  string `json:"name"`
	Hex   string `json:"hex"`
	Image string `json:"image,omitempty"`
}

type ProductSpecs struct {
	Technology string `json:"technology,omitempty"`
	Material   string `json:"material,omitempty"`
	Fit        string `json:"fit,omitempty"`
	Features   string `json:"features,omitempty"`
	Care       string `json:"care,omitempty"`
	Origin     string `json:"origin,omitempty"`
}

type Product struct {
	ID          string         `json:"id"`
	Name        string         `json:"name"`
	Slug        string         `json:"slug"`
	SKU         string         `json:"sku"`
	Category    string         `json:"category"`
	Price       int64          `json:"price"`
	Images      []string       `json:"images"`
	Colors      []ProductColor `json:"colors"`
	SizeType    string         `json:"sizeType"`
	Sizes       []string       `json:"sizes"`
	Stock       int            `json:"stock"`
	SoldCount   int            `json:"soldCount"`
	Rating      float64        `json:"rating"`
	ReviewCount int            `json:"reviewCount"`
	IsNew       bool           `json:"isNew"`
	IsFeatured  bool           `json:"isFeatured"`
	Active      bool           `json:"active"`
	Description string         `json:"description"`
	Specs       ProductSpecs   `json:"specs"`
	CreatedAt   string         `json:"createdAt"`
	UpdatedAt   string         `json:"updatedAt"`
}

type ProductInput struct {
	Name        string         `json:"name"`
	SKU         string         `json:"sku"`
	Category    string         `json:"category"`
	Price       int64          `json:"price"`
	Images      []string       `json:"images"`
	Colors      []ProductColor `json:"colors"`
	SizeType    string         `json:"sizeType"`
	Sizes       []string       `json:"sizes"`
	Stock       int            `json:"stock"`
	SoldCount   int            `json:"soldCount"`
	IsNew       bool           `json:"isNew"`
	IsFeatured  bool           `json:"isFeatured"`
	Active      *bool          `json:"active"`
	Description string         `json:"description"`
	Specs       ProductSpecs   `json:"specs"`
}

type Category struct {
	Slug         string `json:"slug"`
	Name         string `json:"name"`
	Group        string `json:"group"`
	Banner       string `json:"banner"`
	Subtitle     string `json:"subtitle"`
	SortOrder    int    `json:"sortOrder"`
	ProductCount int    `json:"productCount"`
	CreatedAt    string `json:"createdAt,omitempty"`
}

type CategoryInput struct {
	Slug      string `json:"slug"`
	Name      string `json:"name"`
	Group     string `json:"group"`
	Banner    string `json:"banner"`
	Subtitle  string `json:"subtitle"`
	SortOrder int    `json:"sortOrder"`
}

type CategoryStat struct {
	Slug  string `json:"slug"`
	Name  string `json:"name"`
	Count int    `json:"count"`
	Stock int    `json:"stock"`
}

type AdminStats struct {
	Total      int            `json:"total"`
	Active     int            `json:"active"`
	Hidden     int            `json:"hidden"`
	LowStock   int            `json:"lowStock"`
	DBEngine   string         `json:"dbEngine"`
	MediaCount int            `json:"mediaCount"`
	Categories []CategoryStat `json:"categories"`
}

type MediaRecord struct {
	ID       string
	MimeType string
	Data     []byte
}

type HeroSlide struct {
	ID       string `json:"id"`
	Eyebrow  string `json:"eyebrow"`
	Title    string `json:"title"`
	Subtitle string `json:"subtitle"`
	CtaLabel string `json:"ctaLabel"`
	CtaTo    string `json:"ctaTo"`
	Image    string `json:"image"`
}

type SectionBanner struct {
	Eyebrow  string `json:"eyebrow"`
	Title    string `json:"title"`
	Subtitle string `json:"subtitle"`
	To       string `json:"to"`
	Image    string `json:"image"`
}

type ComboCard struct {
	ID        string `json:"id"`
	Title     string `json:"title"`
	ItemsText string `json:"itemsText"`
	PriceText string `json:"priceText"`
	Image     string `json:"image"`
	SKU       string `json:"sku"`
}

type FabricCard struct {
	Title    string `json:"title"`
	Subtitle string `json:"subtitle"`
	Image    string `json:"image"`
}

type SiteSettings struct {
	Phone           string        `json:"phone"`
	PhoneDisplay    string        `json:"phoneDisplay"`
	ZaloUrl         string        `json:"zaloUrl"`
	FacebookUrl     string        `json:"facebookUrl"`
	Announcements   []string      `json:"announcements"`
	HeroSlides      []HeroSlide   `json:"heroSlides"`
	OuterwearBanner SectionBanner `json:"outerwearBanner"`
	PoloBanner      SectionBanner `json:"poloBanner"`
	ShowCombos      *bool         `json:"showCombos,omitempty"`
	Combos          []ComboCard   `json:"combos"`
	ShowFabrics     *bool         `json:"showFabrics,omitempty"`
	Fabrics         []FabricCard  `json:"fabrics"`
	UpdatedAt       string        `json:"updatedAt,omitempty"`
}
