import { describe, expect, it } from 'vitest'
import { learningApi } from './learning-api'

describe('learningApi contract', () => {
  it('exposes required learning client methods', () => {
    const apiContract: {
      enrollInCourse: (courseId: number) => Promise<unknown>
      getCourseProgress: (courseId: number) => Promise<unknown>
      startQuiz: (lessonId: number) => Promise<unknown>
      submitQuiz: (lessonId: number, submission: { answers: Array<{ question_id: number; selected_option_index: number }> }) => Promise<unknown>
      listCertificates: () => Promise<unknown>
      downloadCertificatePDF: (courseId: number) => Promise<Blob>
    } = learningApi

    expect(apiContract).toBeTruthy()
    expect(typeof learningApi.startQuiz).toBe('function')
    expect(typeof learningApi.submitQuiz).toBe('function')
    expect(typeof learningApi.getCourseProgress).toBe('function')
    expect(typeof learningApi.listCertificates).toBe('function')
    expect(typeof learningApi.downloadCertificatePDF).toBe('function')
  })
})
