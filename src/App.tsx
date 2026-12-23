import { useEffect, useState } from 'react';
import AdminDashboard from '@/components/AdminDashboard';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import Courses from '@/components/Courses';
import Services from '@/components/Services';
import About from '@/components/About';
import Pricing from '@/components/Pricing';
import WhyChooseUs from '@/components/WhyChooseUs';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';

function App() {
  const [adminRoute, setAdminRoute] = useState(() => window.location.hash === '#admin');

  useEffect(() => {
    const handleHashChange = () => setAdminRoute(window.location.hash === '#admin');
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (adminRoute) {
    return <AdminDashboard />;
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <Hero />
        <Courses />
        <Services />
        <About />
        <Pricing />
        <WhyChooseUs />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

export default App;
