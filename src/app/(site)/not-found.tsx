import Link from "next/link";

export default function NotFound() {
  return (
    <p className="pt-24">
      Not found. <Link href="/" className="underline underline-offset-2">Back to the fridge</Link>
    </p>
  );
}
