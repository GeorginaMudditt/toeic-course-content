import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

// This script uses the DATABASE_URL from environment variables
// Make sure to set it before running: export DATABASE_URL="your-production-url"
const prisma = new PrismaClient()

async function main() {
  console.log('Setting up production data...')
  console.log('Using DATABASE_URL from environment variables')

  // Create teacher account
  const teacherEmail = 'hello@brizzle-english.com'
  const teacherPassword = 'X-press129'
  
  const existingTeacher = await prisma.user.findUnique({
    where: { email_role: { email: teacherEmail, role: 'TEACHER' } }
  })

  if (!existingTeacher) {
    const hashedPassword = await bcrypt.hash(teacherPassword, 10)
    const teacher = await prisma.user.create({
      data: {
        email: teacherEmail,
        name: 'Teacher',
        password: hashedPassword,
        role: 'TEACHER'
      }
    })
    console.log('✓ Created teacher account:', teacherEmail, 'Password:', teacherPassword)
  } else {
    console.log('✓ Teacher account already exists')
  }

  // Create courses
  const courses = [
    { name: 'TOEIC® Pack - Progress', duration: 15 },
    { name: 'TOEIC® Pack - Perform', duration: 20 },
    { name: 'PRO Pack - Launch', duration: 10 },
    { name: 'PRO Pack - Scale', duration: 20 },
    { name: 'PRO Pack - Lead', duration: 40 },
    { name: 'Travel English', duration: 10 },
    { name: 'Speak English with Confidence', duration: 10 },
    { name: 'Serve and Sell in English', duration: 10 }
  ]

  const teacher = await prisma.user.findUnique({
    where: { email_role: { email: teacherEmail, role: 'TEACHER' } }
  })

  if (teacher) {
    for (const courseData of courses) {
      const existingCourse = await prisma.course.findFirst({
        where: {
          name: courseData.name,
          creatorId: teacher.id
        }
      })

      if (!existingCourse) {
        await prisma.course.create({
          data: {
            ...courseData,
            creatorId: teacher.id
          }
        })
        console.log(`✓ Created course: ${courseData.name}`)
      } else {
        console.log(`✓ Course already exists: ${courseData.name}`)
      }
    }
  }

  // Create demo student account
  const studentEmail = 'student@example.com'
  const studentPassword = 'student123'
  
  const existingStudent = await prisma.user.findUnique({
    where: { email_role: { email: studentEmail, role: 'STUDENT' } }
  })

  if (!existingStudent) {
    const hashedPassword = await bcrypt.hash(studentPassword, 10)
    await prisma.user.create({
      data: {
        email: studentEmail,
        name: 'Demo Student',
        password: hashedPassword,
        role: 'STUDENT'
      }
    })
    console.log('✓ Created demo student account:', studentEmail, 'Password:', studentPassword)
  } else {
    console.log('✓ Demo student account already exists')
  }

  console.log('\nSetup complete!')
  console.log('\nLogin credentials:')
  console.log('Teacher:', teacherEmail, '/', teacherPassword)
  console.log('Student:', studentEmail, '/', studentPassword)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })


