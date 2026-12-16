/**
 * FormStepWizard - Reusable multi-step form wizard component
 */

import { Check } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface WizardStep {
  id: number
  title: string
  icon: LucideIcon
  description: string
}

interface FormStepWizardProps {
  steps: WizardStep[]
  currentStep: number
  accentColor?: 'green' | 'blue' | 'primary'
}

const colorClasses = {
  green: {
    active: 'bg-green-600 text-white ring-4 ring-green-200',
    completed: 'bg-green-500 text-white',
    connector: 'bg-green-500',
    text: 'text-green-600',
  },
  blue: {
    active: 'bg-blue-600 text-white ring-4 ring-blue-200',
    completed: 'bg-blue-500 text-white',
    connector: 'bg-blue-500',
    text: 'text-blue-600',
  },
  primary: {
    active: 'bg-primary text-primary-foreground ring-4 ring-primary/20',
    completed: 'bg-primary text-primary-foreground',
    connector: 'bg-primary',
    text: 'text-primary',
  },
}

export function FormStepWizard({
  steps,
  currentStep,
  accentColor = 'green',
}: FormStepWizardProps) {
  const colors = colorClasses[accentColor]

  return (
    <div className="px-6 py-4 border-b border-border bg-muted/30">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => {
          const Icon = step.icon
          const isActive = currentStep === step.id
          const isCompleted = currentStep > step.id

          return (
            <div key={step.id} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isActive
                      ? colors.active
                      : isCompleted
                      ? colors.completed
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </div>
                <span
                  className={`text-xs mt-1.5 font-medium ${
                    isActive || isCompleted ? colors.text : 'text-muted-foreground'
                  }`}
                >
                  {step.title}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`w-12 h-0.5 mx-2 mt-[-18px] ${
                    currentStep > step.id ? colors.connector : 'bg-muted'
                  }`}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
