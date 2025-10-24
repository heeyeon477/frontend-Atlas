import { useForm } from "react-hook-form"
import { useState } from 'react'
import { z } from 'zod'
import { zodResolver } from "@hookform/resolvers/zod"
import { useNavigate } from "react-router-dom"
import { useAuth } from '../hooks/useAuth'
import InputField from "./InputField"

const schema = z.object({
    brand: z.string().min(2, 'Brand must be contain at least letters').max(20, 'Brand cannot exceed 20 characters'),
    make: z.string().min(1, 'Car model must be at least 1 character long').max(20, 'Model cannot exceed 20 characters'),
    year: z.coerce.number().gte(1950).lte(2025),
    price: z.coerce.number().gte(100).lte(1000000),
    km: z.coerce.number().gte(0).lte(500000),
    cm3: z.coerce.number().gt(0).lte(5000),
    picture: z.any()
      .refine(file => file[0] && file[0].type.startsWith('image/'), { message: 'File must be an image'})
      .refine(file => file[0] && file[0].size <= 1024 * 1024, { message: 'File size must be less than 1MB'}),
})   

const CarForm = () => {
    const navigate = useNavigate()
    const { jwt } = useAuth()
    const { register, handleSubmit,
        formState: {errors, isSubmitting } } = useForm( {
            resolver: zodResolver(schema),
        })
    const [uploadProgress, setUploadProgress] = useState(0)
    const [isUploading, setIsUploading] = useState(false)
    
    let formArray = [
            {
                name: "brand",
                type: "text",
                error: errors.brand
            },
            {
                name: "make",
                type: "text",
                error: errors.make
            },
            {
                name: "year",
                type: "number",
                error: errors.year
            },
            {
                name: "price",
                type: "number",
                error: errors.price
            },
            {
                name: "km",
                type: "number",
                error: errors.km
            },
            {
                name: "cm3",
                type: "number",
                error: errors.cm3
            },
            {
                name: "picture",
                type: "file",
                error: errors.picture
            }
    ]

    const onSubmit = async (data) => {
        const formData = new FormData()
        formArray.forEach((field) => {
            // field is an object like { name: 'brand', type: 'text', error }
            if (field.name === 'picture') {
                // make sure a file was selected
                if (data.picture && data.picture[0]) {
                    formData.append('picture', data.picture[0])
                }
            } else {
                formData.append(field.name, data[field.name])
            }
        })

        // Use XMLHttpRequest so we can track upload progress
        await new Promise((resolve, reject) => {
            try {
                setIsUploading(true)
                setUploadProgress(0)
                const xhr = new XMLHttpRequest()
                const url = `${import.meta.env.VITE_API_URL}/cars/`
                xhr.open('POST', url)
                // set auth header
                if (jwt) {
                    xhr.setRequestHeader('Authorization', `Bearer ${jwt}`)
                }

                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) {
                        const percent = Math.round((event.loaded / event.total) * 100)
                        setUploadProgress(percent)
                    }
                }

                xhr.onload = () => {
                    setIsUploading(false)
                    setUploadProgress(0)
                    let json = {}
                    try {
                        json = JSON.parse(xhr.responseText || '{}')
                    } catch (e) {
                        // ignore parse error
                    }

                    if (xhr.status >= 200 && xhr.status < 300) {
                        resolve(json)
                        navigate('/cars')
                    } else {
                        console.error('Failed to create car:', json)
                        reject(json)
                        // keep current page; optionally show UI error
                    }
                }

                xhr.onerror = () => {
                    setIsUploading(false)
                    setUploadProgress(0)
                    reject(new Error('Network error'))
                }

                xhr.send(formData)
            } catch (err) {
                setIsUploading(false)
                setUploadProgress(0)
                reject(err)
            }
        })
    }
    

    return (
        <div className='flex items-center justify-center'>
            <div className='w-full max-w-xs'>
                <form 
                  className="bg-white shadow-md rounded px-8 pt-6 mb-4"
                  encType="multipart/form-data"
                  onSubmit={handleSubmit(onSubmit)}
                >
                    <h2 className='text-center text-2xl font-bold mb-6'>Insert new car</h2>
                    {formArray.map((item, index) => (
                        <InputField
                          key={index}
                          props={{
                            name: item.name,
                            type: item.type,
                            error: item.error,
                            ...register(item.name),

                          }}
                          />
                    ))}
                                        {uploadProgress > 0 && (
                                                <div className="mb-4">
                                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                                                <div className="bg-green-500 h-2 rounded-full" style={{ width: `${uploadProgress}%` }} />
                                                        </div>
                                                        <p className="text-sm text-gray-600 mt-1">Uploading: {uploadProgress}%</p>
                                                </div>
                                        )}
                    <div className='flex items-center justify-between'>
                        <button
                          className="bg-gray-900 hover:bg-gray-700 text-white w-full font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
                          type="submit"
                                                    disabled={isSubmitting || isUploading}
                          >
                            {isSubmitting ? "Saving.." : "Save new car"}
                          </button>
                    </div>
                </form>
            </div>
        </div>
    )


}
export default CarForm
