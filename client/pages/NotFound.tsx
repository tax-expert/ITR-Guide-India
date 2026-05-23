import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="text-center space-y-4">
        <p className="text-6xl font-bold text-blue-600">404</p>
        <h1 className="text-2xl font-semibold text-foreground">
          Page Not Found
        </h1>
        <p className="text-muted-foreground">
          The page you are looking for does not exist.
        </p>
        <Link
          to="/"
          className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-lg transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
