import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Shield, Database, Cloud, Clock, Bell, Lock, 
  ArrowRight, CheckCircle, Server, Folder, 
  ChevronDown, Menu, X, Zap, Star
} from 'lucide-react'

function Landing() {
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [expandedStep, setExpandedStep] = useState(null)

  const features = [
    {
      icon: Database,
      title: 'Database Backups',
      description: 'Automated MySQL and PostgreSQL backups with compression. Never lose your data again.'
    },
    {
      icon: Folder,
      title: 'File Backups',
      description: 'Backup entire directories and files with ZIP compression. Protect your important documents.'
    },
    {
      icon: Cloud,
      title: 'Cloud Storage',
      description: 'Store backups on Google Drive, SFTP servers, or S3. Your data, your choice.'
    },
    {
      icon: Clock,
      title: 'Scheduled Backups',
      description: 'Set custom schedules with cron expressions. Automate your backup strategy effortlessly.'
    },
    {
      icon: Bell,
      title: 'Smart Notifications',
      description: 'Get alerts via Telegram, Email, or Webhooks. Stay informed about your backup status.'
    },
    {
      icon: Lock,
      title: 'Secure & Encrypted',
      description: 'AES-256-GCM encryption for credentials. Your sensitive data is always protected.'
    }
  ]

  const steps = [
    {
      number: '01',
      title: 'Create Your Account',
      description: 'Sign in using your Organization ID and API Key. Get started in seconds - no complex setup required.',
      details: [
        'Enter your Organization ID in the login field',
        'Add your API Key to authenticate',
        'Access your personalized dashboard instantly'
      ]
    },
    {
      number: '02',
      title: 'Connect Storage',
      description: 'Add where you want to store your backups. Choose from multiple storage options.',
      details: [
        'Go to Storage section in the sidebar',
        'Add Google Drive, SFTP, or S3 credentials',
        'Test connection to verify setup'
      ]
    },
    {
      number: '03',
      title: 'Create Backup Job',
      description: 'Set up your first backup job to protect your databases or files.',
      details: [
        'Navigate to Backup Jobs → New Job',
        'Choose database (MySQL/PostgreSQL) or file backup',
        'Configure source details and destination storage',
        'Set schedule (hourly, daily, weekly, or custom cron)'
      ]
    },
    {
      number: '04',
      title: 'Monitor & Manage',
      description: 'Track your backups, view history, and manage retention policies.',
      details: [
        'View job status on Dashboard',
        'Check Job History for detailed logs',
        'Set retention rules to auto-delete old backups',
        'Get notified on success or failure'
      ]
    }
  ]

  const stats = [
    { value: '2', label: 'Team Members', suffix: '+' },
    { value: '50+', label: 'Backups Completed', suffix: '' },
    { value: '99.9%', label: 'Uptime', suffix: '' },
    { value: '24/7', label: 'Support', suffix: '' }
  ]

  const toggleStep = (index) => {
    setExpandedStep(expandedStep === index ? null : index)
  }

  return (
    <div className="landing-page">
      {/* Header */}
      <header className="header">
        <div className="header-container">
          <div className="header-logo">
            <Shield className="logo-icon" />
            <span>BackupVault</span>
          </div>
          
          <nav className="header-nav desktop-nav">
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#pricing">Pricing</a>
          </nav>

          <div className="header-actions">
            <button className="btn btn-outline" onClick={() => navigate('/login')}>
              Sign In
            </button>
            <button className="btn btn-primary" onClick={() => navigate('/signup')}>
              Get Started
            </button>
          </div>

          <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="mobile-nav">
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)}>Pricing</a>
            <button className="btn btn-primary" style={{width: '100%'}} onClick={() => navigate('/signup')}>
              Get Started
            </button>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-bg"></div>
        <div className="hero-container">
          <div className="hero-badge">
            <Zap size={14} />
            <span>Now with AI-powered scheduling</span>
          </div>
          <h1 className="hero-title">
            Secure Your Data with<br />
            <span className="gradient-text">Automated Backups</span>
          </h1>
          <p className="hero-description">
            BackupVault is your all-in-one solution for automated database and file backups. 
            Schedule, store, and protect your critical data with enterprise-grade encryption.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/signup')}>
              Start Free Trial
              <ArrowRight size={20} />
            </button>
            <button className="btn btn-outline btn-lg" onClick={() => document.getElementById('how-it-works').scrollIntoView({behavior: 'smooth'})}>
              See How It Works
            </button>
          </div>
          <div className="hero-stats">
            {stats.map((stat, index) => (
              <div key={index} className="hero-stat">
                <span className="hero-stat-value">{stat.value}{stat.suffix}</span>
                <span className="hero-stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="features">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">Features</span>
            <h2 className="section-title">Everything You Need</h2>
            <p className="section-description">
              Powerful features to protect your data without the complexity
            </p>
          </div>
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon">
                  <feature.icon size={24} />
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="how-it-works">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">How It Works</span>
            <h2 className="section-title">Get Started in 4 Easy Steps</h2>
            <p className="section-description">
              Simple setup process to start protecting your data in minutes
            </p>
          </div>
          
          <div className="steps-container">
            {steps.map((step, index) => (
              <div 
                key={index} 
                className={`step-card ${expandedStep === index ? 'expanded' : ''}`}
                onClick={() => toggleStep(index)}
              >
                <div className="step-header">
                  <span className="step-number">{step.number}</span>
                  <div className="step-title-group">
                    <h3 className="step-title">{step.title}</h3>
                    <p className="step-description">{step.description}</p>
                  </div>
                  <ChevronDown className={`step-chevron ${expandedStep === index ? 'rotated' : ''}`} />
                </div>
                {expandedStep === index && (
                  <div className="step-details">
                    <ul>
                      {step.details.map((detail, i) => (
                        <li key={i}>
                          <CheckCircle size={16} />
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="cta-box">
            <h3>Ready to protect your data?</h3>
            <p>Join hundreds of users who trust BackupVault for their backup needs.</p>
            <button className="btn btn-primary" onClick={() => navigate('/signup')}>
              Start Your Free Trial
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="pricing">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">Pricing</span>
            <h2 className="section-title">Simple, Transparent Pricing</h2>
            <p className="section-description">
              Start free, scale as you grow. No hidden fees.
            </p>
          </div>
          
          <div className="pricing-grid">
            <div className="pricing-card featured">
              <div className="pricing-badge">Most Popular</div>
              <h3 className="pricing-name">Starter</h3>
              <div className="pricing-price">
                <span className="price">$0</span>
                <span className="period">/month</span>
              </div>
              <p className="pricing-description">Perfect for small projects and testing</p>
              <ul className="pricing-features">
                <li><CheckCircle size={16} /> Up to 3 backup jobs</li>
                <li><CheckCircle size={16} /> 5GB storage</li>
                <li><CheckCircle size={16} /> Daily backups</li>
                <li><CheckCircle size={16} /> Email support</li>
                <li><CheckCircle size={16} /> Basic encryption</li>
              </ul>
              <button className="btn btn-primary" onClick={() => navigate('/signup')}>
                Get Started Free
              </button>
            </div>

            <div className="pricing-card">
              <h3 className="pricing-name">Pro</h3>
              <div className="pricing-price">
                <span className="price">$29</span>
                <span className="period">/month</span>
              </div>
              <p className="pricing-description">For growing businesses</p>
              <ul className="pricing-features">
                <li><CheckCircle size={16} /> Unlimited backup jobs</li>
                <li><CheckCircle size={16} /> 100GB storage</li>
                <li><CheckCircle size={16} /> Hourly backups</li>
                <li><CheckCircle size={16} /> Priority support</li>
                <li><CheckCircle size={16} /> Advanced encryption</li>
                <li><CheckCircle size={16} /> Custom retention</li>
              </ul>
              <button className="btn btn-outline" onClick={() => navigate('/login')}>
                Contact Sales
              </button>
            </div>

            <div className="pricing-card">
              <h3 className="pricing-name">Enterprise</h3>
              <div className="pricing-price">
                <span className="price">Custom</span>
              </div>
              <p className="pricing-description">For large organizations</p>
              <ul className="pricing-features">
                <li><CheckCircle size={16} /> Everything in Pro</li>
                <li><CheckCircle size={16} /> Unlimited storage</li>
                <li><CheckCircle size={16} /> Real-time backups</li>
                <li><CheckCircle size={16} /> 24/7 dedicated support</li>
                <li><CheckCircle size={16} /> Custom integrations</li>
                <li><CheckCircle size={16} /> SLA guarantee</li>
              </ul>
              <button className="btn btn-outline" onClick={() => navigate('/login')}>
                Contact Sales
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-container">
          <div className="footer-main">
            <div className="footer-brand">
              <div className="footer-logo">
                <Shield />
                <span>BackupVault</span>
              </div>
              <p className="footer-description">
                Secure, automated backups for databases and files. 
                Protect what matters most with enterprise-grade security.
              </p>
            </div>
            <div className="footer-links">
              <div className="footer-column">
                <h4>Product</h4>
                <a href="#features">Features</a>
                <a href="#pricing">Pricing</a>
                <a href="#how-it-works">How It Works</a>
              </div>
              <div className="footer-column">
                <h4>Resources</h4>
                <a href="#">Documentation</a>
                <a href="#">API Reference</a>
                <a href="#">Support</a>
              </div>
              <div className="footer-column">
                <h4>Company</h4>
                <a href="#">About</a>
                <a href="#">Blog</a>
                <a href="#">Careers</a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2026 BackupVault. All rights reserved.</p>
            <div className="footer-social">
              <a href="#" aria-label="Twitter"><Star size={20} /></a>
              <a href="#" aria-label="GitHub"><Server size={20} /></a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Landing
