import ListingForm from "@/components/seller/ListingForm";

export default function AddListingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Add Listing</h1>
        <p className="mt-1 text-sm text-stone-500">
          Publish a new listing on Bechedaw.com.
        </p>
      </div>
      <ListingForm />
    </div>
  );
}
