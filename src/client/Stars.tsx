export function Stars({ count }: { count: number }) {
  return (
    <span className="stars" role="img" aria-label={`${count} of 3 stars`}>
      {'★'.repeat(count) + '☆'.repeat(3 - count)}
    </span>
  );
}
