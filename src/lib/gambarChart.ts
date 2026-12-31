/** Link snapshot TradingView (tradingview.com/x/ID/) → URL gambar PNG-nya; selain itu dipakai apa adanya. */
export function gambarChart(url: string): string {
  const m = url.match(/tradingview\.com\/x\/([A-Za-z0-9]+)/);
  return m ? `https://s3.tradingview.com/snapshots/${m[1][0].toLowerCase()}/${m[1]}.png` : url;
}
