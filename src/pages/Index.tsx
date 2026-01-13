import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Shield, Clock, Award, Phone, Wrench, Car, MessageCircle, MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ServiceCard } from "@/components/services/ServiceCard";
import { services } from "@/data/services";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar transparentOnHero />
      
      {/* WhatsApp CTA - Fixed */}
      <a
        href="https://wa.me/254729219485?text=Hi%2C%20I%20need%20a%20mechanic%20near%20me"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact us on WhatsApp for mechanic services"
        className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full bg-[#25D366] text-white px-4 py-3 shadow-elevated hover:bg-[#1EBE5D] transition-transform hover:-translate-y-1"
      >
        <MessageCircle className="w-5 h-5" aria-hidden="true" />
        <span className="text-sm font-semibold">Text us on WhatsApp</span>
      </a>
      
      {/* Hero Section - Main H1 for "Mechanic Near Me" */}
      <header id="hero-section" className="relative pt-20 lg:pt-24 overflow-hidden" role="banner">
        <div className="absolute inset-0" aria-hidden="true">
          <picture className="block w-full h-full">
            <source media="(max-width: 768px)" srcSet="/hero-roadside-mobile.png" />
            <img
              src="/hero-roadside.png"
              alt="Mobile mechanic providing roadside assistance in Kenya - 24/7 service available"
              className="w-full h-full object-cover"
              loading="eager"
              fetchPriority="high"
            />
          </picture>
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-background/70" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-glow opacity-60" aria-hidden="true" />
        
        <div className="relative container mx-auto px-4 py-16 lg:py-24">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-4"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </span>
                <span>24/7 Emergency Service Available</span>
              </div>
              
              {/* Primary H1 - Optimized for "Mechanic Near Me" */}
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight">
                <span className="sr-only">Call A Mechanic Kenya - </span>
                Mechanic Near Me{" "}
                <span className="text-gradient">At Your Doorstep</span>
              </h1>
              
              <p className="hero-description text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
                Need a <strong>mobile mechanic near you</strong>? From emergency roadside assistance to complete auto repairs, 
                our certified technicians come to your location in <strong>30 minutes or less</strong>. 
                Fast, reliable, and professional service across Kenya.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Button variant="hero" size="xl" asChild>
                <Link to="/request" aria-label="Request a mechanic near you now">
                  Request Mechanic Near Me
                  <ArrowRight className="w-5 h-5 ml-2" aria-hidden="true" />
                </Link>
              </Button>
              <Button variant="glass" size="xl" asChild>
                <a href="tel:+254729219485" aria-label="Call our 24/7 hotline for immediate assistance">
                  <Phone className="w-5 h-5 mr-2" aria-hidden="true" />
                  Call Now: 24/7
                </a>
              </Button>
            </motion.div>

            {/* Location indicator for local SEO */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex items-center justify-center gap-2 text-muted-foreground text-sm"
            >
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>Serving Nairobi, Mombasa, Kisumu, Nakuru, Eldoret & all of Kenya</span>
            </motion.div>
          </div>
        </div>

        {/* Trust Badges - Important for E-A-T signals */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="relative container mx-auto px-4 pb-16"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto" role="list" aria-label="Our service guarantees">
            {[
              { icon: Clock, title: "30 Min Response", desc: "Quick arrival guaranteed", ariaLabel: "Fast 30 minute response time" },
              { icon: Shield, title: "Licensed & Insured", desc: "Certified professionals", ariaLabel: "All mechanics are licensed and insured" },
              { icon: Award, title: "5-Star Rated", desc: "Trusted by thousands", ariaLabel: "Five star rated service" },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-4 p-4 rounded-xl glass"
                role="listitem"
                aria-label={item.ariaLabel}
              >
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center" aria-hidden="true">
                  <item.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </header>

      {/* Main Content */}
      <main>
        {/* How It Works - Process Section */}
        <section className="py-16 lg:py-24" aria-labelledby="how-it-works-heading">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
              >
                <h2 id="how-it-works-heading" className="text-3xl md:text-4xl font-bold mb-4">
                  How to Get a <span className="text-gradient">Mechanic Near You</span>
                </h2>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                  Getting a mobile mechanic to your location is simple. Follow these three easy steps.
                </p>
              </motion.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto" role="list">
              {[
                {
                  step: "01",
                  title: "Request a Mechanic",
                  description: "Fill out our simple form with your car details and location. Our system finds the nearest available mechanic to you.",
                },
                {
                  step: "02",
                  title: "Mechanic Dispatched",
                  description: "A certified mechanic is dispatched to your exact location. Track their arrival in real-time on your phone.",
                },
                {
                  step: "03",
                  title: "Problem Fixed On-Site",
                  description: "Your mechanic arrives, diagnoses and fixes the issue at your location. Pay securely after completion.",
                },
              ].map((item, idx) => (
                <motion.article
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1, duration: 0.5 }}
                  className="relative text-center"
                  role="listitem"
                >
                  <div className="text-6xl font-extrabold text-primary/10 mb-4" aria-hidden="true">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-bold mb-2 text-foreground">{item.title}</h3>
                  <p className="text-muted-foreground text-sm">{item.description}</p>
                  {idx < 2 && (
                    <div className="hidden md:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-primary/50 to-transparent -translate-x-1/2" aria-hidden="true" />
                  )}
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section className="py-16 lg:py-24 bg-card/50" aria-labelledby="services-heading">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
              >
                <h2 id="services-heading" className="service-title text-3xl md:text-4xl font-bold mb-4">
                  Mobile Mechanic <span className="text-gradient">Services Near You</span>
                </h2>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                  Comprehensive automotive services delivered by certified technicians at your location. 
                  No need to visit a garage - we bring professional car repair to you.
                </p>
              </motion.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {services.map((service, index) => (
                <ServiceCard key={service.id} {...service} index={index} />
              ))}
            </div>
          </div>
        </section>

        {/* About Our Service Section */}
        <section className="py-16 lg:py-24 bg-card/50" aria-labelledby="about-heading">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="text-center mb-12"
              >
                <h2 id="about-heading" className="text-3xl md:text-4xl font-bold mb-4">
                  Kenya's <span className="text-gradient">#1 Mobile Mechanic Service</span>
                </h2>
                <p className="text-muted-foreground max-w-3xl mx-auto text-lg">
                  Call A Mechanic is Kenya's leading on-demand mobile mechanic platform. We connect you with certified, 
                  experienced mechanics who come directly to your location - whether you're at home, work, or stranded 
                  on the roadside. No more searching for "mechanic near me" and driving to a garage.
                </p>
              </motion.div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* The Service Provider */}
                <motion.article
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="glass p-8 rounded-2xl"
                >
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4" aria-hidden="true">
                    <Wrench className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold mb-4 text-foreground">Certified Mobile Mechanics</h3>
                  <p className="text-muted-foreground">
                    Our mechanics are well-equipped professionals experienced with both diesel and petrol engines. 
                    With modern diagnostic scan tools and proper equipment, we troubleshoot and fix issues on-site. 
                    Average response time: <strong>under 30 minutes</strong> in major cities.
                  </p>
                </motion.article>

                {/* Our Work */}
                <motion.article
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="glass p-8 rounded-2xl"
                >
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4" aria-hidden="true">
                    <Car className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold mb-4 text-foreground">All Vehicle Makes & Models</h3>
                  <p className="text-muted-foreground">
                    We service all vehicles: <strong>Toyota, Nissan, Mitsubishi, Subaru, Volvo, BMW, Mercedes, 
                    Peugeot, Ford, Fiat</strong>, and more. From simple jump starts to complex electrical diagnostics 
                    on modern vehicles - our mechanics handle it all at your location.
                  </p>
                </motion.article>
              </div>
            </div>
          </div>
        </section>

        {/* Service Areas Section - Important for Local SEO */}
        <section className="py-16 lg:py-24" aria-labelledby="areas-heading">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="max-w-4xl mx-auto text-center"
            >
              <h2 id="areas-heading" className="text-3xl md:text-4xl font-bold mb-6">
                <span className="text-gradient">Areas We Serve</span> - Find a Mechanic Near You
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Our mobile mechanics are available 24/7 across Kenya. No matter where you are, 
                we'll dispatch a certified mechanic to your exact location.
              </p>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
                {[
                  { city: "Nairobi", areas: "Westlands, Kilimani, Karen, Lavington, CBD, Parklands, South B/C" },
                  { city: "Mombasa", areas: "Nyali, Bamburi, Likoni, Changamwe, Kisauni" },
                  { city: "Kisumu", areas: "Milimani, Mamboleo, Nyalenda, Kondele" },
                  { city: "Nakuru", areas: "Milimani, Section 58, Lanet, Naivasha Road" },
                  { city: "Eldoret", areas: "Town Center, Elgon View, Langas, Pioneer" },
                  { city: "Thika", areas: "Makongeni, Landless, Ngoingwa, Garissa Road" },
                  { city: "Kiambu", areas: "Ruiru, Juja, Githurai, Ruaka, Banana" },
                  { city: "More Areas", areas: "Machakos, Nyeri, Meru, Malindi, Naivasha..." },
                ].map((location, idx) => (
                  <div key={idx} className="p-4 rounded-lg bg-card/50">
                    <h3 className="font-bold text-foreground flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                      {location.city}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">{location.areas}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Why Choose Us Section */}
        <section className="py-16 lg:py-24 bg-card/50" aria-labelledby="why-choose-heading">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="max-w-4xl mx-auto text-center"
            >
              <h2 id="why-choose-heading" className="text-3xl md:text-4xl font-bold mb-6">
                Why Choose <span className="text-gradient">Call A Mechanic</span>?
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Car breakdowns happen at the worst times — when you're far from a garage, rushing to a meeting, 
                or stranded late at night. Don't waste time searching for "mechanic near me open now".
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left mb-8">
                {[
                  { icon: Clock, title: "30-Min Response", desc: "We arrive in 30 minutes or less in major cities" },
                  { icon: Shield, title: "Transparent Pricing", desc: "Upfront quotes, no hidden fees, pay after service" },
                  { icon: Star, title: "Quality Guaranteed", desc: "All work comes with service warranty" },
                ].map((item, idx) => (
                  <div key={idx} className="p-6 rounded-xl glass">
                    <item.icon className="w-8 h-8 text-primary mb-4" aria-hidden="true" />
                    <h3 className="font-bold text-foreground mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </div>
                ))}
              </div>
              
              <p className="text-xl text-foreground font-medium">
                We bring the garage to you — so you can relax knowing we've got you covered, 24/7.
              </p>
            </motion.div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 lg:py-24 bg-gradient-card" aria-labelledby="cta-heading">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="relative rounded-3xl overflow-hidden"
            >
              <div className="absolute inset-0 bg-primary/5" aria-hidden="true" />
              <div className="relative p-8 lg:p-16 text-center">
                <h2 id="cta-heading" className="text-3xl md:text-4xl font-bold mb-4">
                  Need a Mechanic <span className="text-gradient">Near You Right Now?</span>
                </h2>
                <p className="text-muted-foreground max-w-xl mx-auto mb-8">
                  Don't wait. Our 24/7 emergency response team is standing by to dispatch a mechanic to your location immediately.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Button variant="hero" size="xl" asChild>
                    <Link to="/request?service=emergency" aria-label="Request emergency mechanic assistance now">
                      Emergency Request
                      <ArrowRight className="w-5 h-5 ml-2" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button variant="outline" size="xl" asChild>
                    <a href="tel:+254729219485" aria-label="Call our emergency hotline">
                      <Phone className="w-5 h-5 mr-2" aria-hidden="true" />
                      +254 729 219485
                    </a>
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Index;
