package store

import "banganhstore-api/internal/model"

// SeedCategories are inserted ONCE on a brand-new database (never re-inserted if admin deletes them).
var SeedCategories = []model.Category{
	{Slug: "ao-khoac", Name: "Áo khoác nữ", Group: "ao-nu", Banner: "/images/banners/banner-outerwear.jpg", Subtitle: "Áo khoác dạ, da lộn, cardigan & trench coat thanh lịch", SortOrder: 1},
	{Slug: "vay-dam", Name: "Váy & Đầm", Group: "vay-dam", Banner: "/images/banners/banner-polo.jpg", Subtitle: "Đầm công sở, váy dự tiệc & váy dạo phố nữ tính", SortOrder: 2},
	{Slug: "ao-so-mi", Name: "Áo sơ mi & Kiểu", Group: "ao-nu", Banner: "/images/banners/hero-office.jpg", Subtitle: "Áo sơ mi lụa, áo kiểu thanh lịch tôn dáng", SortOrder: 3},
	{Slug: "ao-thun", Name: "Áo thun & Len", Group: "ao-nu", Banner: "/images/banners/hero-polo.jpg", Subtitle: "Áo thun cotton, áo len dệt kim mềm mịn dễ phối đồ", SortOrder: 4},
	{Slug: "ao-blazer", Name: "Áo blazer nữ", Group: "ao-nu", Banner: "/images/banners/hero-office.jpg", Subtitle: "Blazer công sở hiện đại, chuẩn phom tôn dáng", SortOrder: 5},
	{Slug: "chan-vay", Name: "Chân váy", Group: "vay-dam", Banner: "/images/banners/hero-polo.jpg", Subtitle: "Chân váy xếp ly, chữ A & midi duyên dáng", SortOrder: 6},
	{Slug: "quan-au", Name: "Quần âu & Ống rộng", Group: "quan-nu", Banner: "/images/banners/hero-office.jpg", Subtitle: "Quần âu cạp cao hack dáng, thoải mái cả ngày", SortOrder: 7},
	{Slug: "quan-jeans", Name: "Quần jeans & Kaki", Group: "quan-nu", Banner: "/images/banners/hero-jacket.jpg", Subtitle: "Năng động, trẻ trung, dễ phối mọi phong cách", SortOrder: 8},
	{Slug: "phu-kien", Name: "Phụ kiện", Group: "phu-kien", Banner: "/images/banners/banner-polo.jpg", Subtitle: "Túi xách, thắt lưng & phụ kiện hoàn thiện outfit", SortOrder: 9},
}

// SeedProducts is intentionally empty — no sample products are ever seeded.
var SeedProducts = []model.Product{}

// LegacySeedProductIDs lists all 17 old menswear demo product IDs to clean up once from legacy DBs.
var LegacySeedProductIDs = []string{
	"prod-ewcw001",
	"prod-hwcl900",
	"prod-gwcf004",
	"prod-gwcu052",
	"prod-gwcb008",
	"prod-hblz012",
	"prod-gstp048",
	"prod-hstp102",
	"prod-gstp091",
	"prod-hsml021",
	"prod-hsml035",
	"prod-hsts902",
	"prod-hsts915",
	"prod-eqat002",
	"prod-eqkk019",
	"prod-ewbw001",
	"prod-acc001",
}
