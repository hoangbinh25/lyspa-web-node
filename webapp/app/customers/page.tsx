import CustomerDashboard from "@/components/customer-dashboard";

export default async function Home() {

  const userData = {
    email: "",
    name: "",
    role: "",
  };

  return <CustomerDashboard user={userData} />;
}
