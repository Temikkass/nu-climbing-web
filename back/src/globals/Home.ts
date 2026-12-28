import type { GlobalConfig } from 'payload'

// The top of the home page: the big photo and the yellow box on it.
export const Home: GlobalConfig = {
  slug: 'home',
  label: 'Home page',
  access: { read: () => true },
  fields: [
    {
      name: 'image',
      label: 'Big photo',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'A wide (horizontal) photo looks best. Empty: the standard photo.' },
    },
    { name: 'title', type: 'text', required: true, defaultValue: 'NU Climbing Club', maxLength: 60 },
    {
      name: 'text',
      type: 'textarea',
      required: true,
      maxLength: 300,
      defaultValue:
        'We are a group of students who share a passion for climbing, and we want to share it with everyone around us.',
    },
  ],
}
