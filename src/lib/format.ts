export function formatVND(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('en-US')}₫`;
}

export function buildContactInquiry(params: {
  name: string;
  sku: string;
  color?: string;
  size?: string;
  price: number;
}): string {
  const parts = [`Chào Băng Anh Store, mình muốn tư vấn đặt hàng sản phẩm: ${params.name}`];
  parts.push(`Mã: ${params.sku}`);
  if (params.color) parts.push(`Màu: ${params.color}`);
  if (params.size) parts.push(`Size: ${params.size}`);
  parts.push(`Giá: ${formatVND(params.price)}`);
  return parts.join(' | ');
}
