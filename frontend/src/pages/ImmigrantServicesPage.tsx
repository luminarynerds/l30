/**
 * Immigrant Services Page
 *
 * Main dashboard and hub for immigrant services features including:
 * - Citizenship resources
 * - ESL classes and enrollments
 * - Conversation circles
 * - Cultural programs
 * - Translation services
 * - Community liaison contacts
 * - Multilingual collection development
 * - Welcome packet assembly
 * - Partner organization directory
 * - Impact storytelling
 */

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

interface ServiceCard {
  id: string
  title: string
  description: string
  icon: string
  color: string
  route: string
}

const SERVICES: ServiceCard[] = [
  {
    id: 'citizenship',
    title: 'Citizenship Resources',
    description: 'Collection of citizenship and immigration resources for patrons',
    icon: '🏛️',
    color: 'bg-earth-100 dark:bg-earth-800/30',
    route: '/immigrant-services/citizenship-resources',
  },
  {
    id: 'esl',
    title: 'ESL Classes',
    description: 'English as Second Language classes and enrollment management',
    icon: '📚',
    color: 'bg-green-100 dark:bg-green-900/30',
    route: '/immigrant-services/esl-classes',
  },
  {
    id: 'circles',
    title: 'Conversation Circles',
    description: 'Manage language practice and cultural exchange circles',
    icon: '💬',
    color: 'bg-purple-100 dark:bg-purple-900/30',
    route: '/immigrant-services/conversation-circles',
  },
  {
    id: 'cultural',
    title: 'Cultural Programs',
    description: 'Track celebrations and cultural programs for community integration',
    icon: '🎉',
    color: 'bg-pink-100 dark:bg-pink-900/30',
    route: '/immigrant-services/cultural-programs',
  },
  {
    id: 'translation',
    title: 'Translation Services',
    description: 'Coordinate translation and interpretation services',
    icon: '🌐',
    color: 'bg-yellow-100 dark:bg-yellow-900/30',
    route: '/immigrant-services/translation-services',
  },
  {
    id: 'liaisons',
    title: 'Community Liaisons',
    description: 'Manage community liaison contacts and relationships',
    icon: '👥',
    color: 'bg-red-100 dark:bg-red-900/30',
    route: '/immigrant-services/liaisons',
  },
  {
    id: 'multilingual',
    title: 'Multilingual Resources',
    description: 'Develop and manage multilingual collection',
    icon: '📖',
    color: 'bg-indigo-100 dark:bg-indigo-900/30',
    route: '/immigrant-services/multilingual-resources',
  },
  {
    id: 'welcome',
    title: 'Welcome Packets',
    description: 'Assemble and distribute welcome packets for new residents',
    icon: '📦',
    color: 'bg-orange-100 dark:bg-orange-900/30',
    route: '/immigrant-services/welcome-packets',
  },
  {
    id: 'partners',
    title: 'Partner Organizations',
    description: 'Directory of partner organizations serving immigrants',
    icon: '🤝',
    color: 'bg-teal-100 dark:bg-teal-900/30',
    route: '/immigrant-services/partners',
  },
  {
    id: 'impact',
    title: 'Impact Stories',
    description: 'Share and manage immigrant success stories',
    icon: '⭐',
    color: 'bg-lime-100 dark:bg-lime-900/30',
    route: '/immigrant-services/impact-stories',
  },
]

export default function ImmigrantServicesPage() {
  const navigate = useNavigate()
  const [selectedService, setSelectedService] = useState<string | null>(null)

  const handleServiceClick = (route: string) => {
    navigate(route)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-12">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-earth-900 dark:text-earth-50 mb-4">
            🌍 Immigrant Services & Community Integration
          </h1>
          <p className="text-xl text-earth-700 dark:text-earth-200 max-w-3xl mx-auto">
            Welcome to our comprehensive immigrant services hub. Explore resources,
            programs, and partnerships designed to support our immigrant community
            and facilitate their integration into our library and broader community.
          </p>
        </div>

        {/* Welcome Message */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg p-8 mb-12">
          <h2 className="text-2xl font-semibold text-earth-900 dark:text-earth-50 mb-4">Welcome Everyone to the Community</h2>
          <p className="text-earth-700 dark:text-earth-200 leading-relaxed mb-4">
            Our library is committed to serving all members of our community, including
            immigrants and people from diverse backgrounds. Through these services, we aim to:
          </p>
          <ul className="space-y-2 text-earth-700 dark:text-earth-200 ml-6">
            <li>✓ Provide access to citizenship and legal immigration resources</li>
            <li>✓ Offer English language learning opportunities through ESL classes</li>
            <li>✓ Foster cultural exchange and community building</li>
            <li>✓ Connect patrons with translation and interpretation services</li>
            <li>✓ Partner with community organizations to expand our reach</li>
            <li>✓ Celebrate immigrant stories and contributions to our community</li>
          </ul>
        </div>
      </div>

      {/* Services Grid */}
      <div className="max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-earth-900 dark:text-earth-50 mb-8">Services Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              isSelected={selectedService === service.id}
              onSelect={() => setSelectedService(service.id)}
              onClick={() => handleServiceClick(service.route)}
            />
          ))}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="max-w-7xl mx-auto mt-16">
        <h2 className="text-3xl font-bold text-earth-900 dark:text-earth-50 mb-8">Service Statistics</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatCard title="Active Programs" value="12+" icon="📋" />
          <StatCard title="Languages Served" value="25+" icon="🗣️" />
          <StatCard title="Partner Orgs" value="30+" icon="🏢" />
          <StatCard title="Community Liaisons" value="15+" icon="👤" />
        </div>
      </div>

      {/* Resources Section */}
      <div className="max-w-7xl mx-auto mt-16 mb-12">
        <h2 className="text-3xl font-bold text-earth-900 dark:text-earth-50 mb-8">Quick Access Resources</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ResourceCard
            title="Citizenship Information"
            description="Learn about the citizenship process, requirements, and resources"
            link="Check Resources"
            color="bg-earth-50 dark:bg-earth-800/20"
          />
          <ResourceCard
            title="ESL Programs"
            description="Explore available English language classes by proficiency level"
            link="View Classes"
            color="bg-green-50 dark:bg-green-900/20"
          />
          <ResourceCard
            title="Community Events"
            description="Discover upcoming cultural programs and community gatherings"
            link="Browse Events"
            color="bg-pink-50 dark:bg-pink-900/20"
          />
          <ResourceCard
            title="Support Services"
            description="Find translation services, liaisons, and partner organizations"
            link="Get Help"
            color="bg-yellow-50 dark:bg-yellow-900/20"
          />
        </div>
      </div>
    </div>
  )
}

interface ServiceCardProps {
  service: ServiceCard
  isSelected: boolean
  onSelect: () => void
  onClick: () => void
}

function ServiceCard({ service, isSelected, onSelect, onClick }: ServiceCardProps) {
  return (
    <div
      onClick={() => {
        onSelect()
        onClick()
      }} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => {
        onSelect()
        onClick()
      })(); } }}
      className={`cursor-pointer transition-all duration-300 rounded-lg overflow-hidden shadow-md hover:shadow-xl ${
        service.color
      } ${isSelected ? 'ring-2 ring-indigo-500' : ''} hover:scale-105`}
    >
      <div className="p-6 h-full">
        <div className="text-4xl mb-3">{service.icon}</div>
        <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-2">{service.title}</h3>
        <p className="text-earth-700 dark:text-earth-200 text-sm leading-relaxed">{service.description}</p>
        <div className="mt-4 pt-4 border-t border-earth-300 dark:border-earth-500 border-opacity-50">
          <span className="text-indigo-600 font-semibold text-sm">
            Explore →
          </span>
        </div>
      </div>
    </div>
  )
}

interface StatCardProps {
  title: string
  value: string
  icon: string
}

function StatCard({ title, value, icon }: StatCardProps) {
  return (
    <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6 text-center">
      <div className="text-3xl mb-3">{icon}</div>
      <p className="text-earth-600 dark:text-earth-300 text-sm mb-2">{title}</p>
      <p className="text-3xl font-bold text-indigo-600">{value}</p>
    </div>
  )
}

interface ResourceCardProps {
  title: string
  description: string
  link: string
  color: string
}

function ResourceCard({ title, description, link, color }: ResourceCardProps) {
  return (
    <div className={`rounded-lg p-6 ${color} transition-all duration-300 hover:shadow-lg`}>
      <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-2">{title}</h3>
      <p className="text-earth-700 dark:text-earth-200 mb-4 text-sm">{description}</p>
      <button className="text-indigo-600 font-semibold hover:text-indigo-800 dark:text-indigo-300 transition-colors">
        {link} →
      </button>
    </div>
  )
}
