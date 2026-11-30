import Link from "next/link";

const HomePage = () => (
  <header className="space-y-4 text-center">
    <h1 className="text-3xl font-semibold">Book a doctor without the waiting</h1>
    <p className="text-muted-foreground">Choose a doctor, pick a time, and skip the queue.</p>
    <Link href="/doctors" className="inline-block rounded-md bg-gray-800 px-4 py-2 text-white">
      Find a doctor
    </Link>
  </header>
);

export default HomePage;