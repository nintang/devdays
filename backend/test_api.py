#discontinued
import requests
from dotenv import load_dotenv
import os
from openai import OpenAI
import base64
from pdf2image import convert_from_path
import io
import sys
import fitz
from PIL import Image
import google.generativeai as genai

load_dotenv()

GOOGLE_API_KEY = os.getenv('GOOGLE_API')

print(GOOGLE_API_KEY)

try:
    # GOOGLE_API_KEY = os.environ.get('GOOGLE_API_KEY')
    if GOOGLE_API_KEY is None:
        print(GOOGLE_API_KEY)
        raise ValueError("GOOGLE_API_KEY environment variable not set.")
    genai.configure(api_key=GOOGLE_API_KEY)
except ValueError as e:
    print(e)
    sys.exit("Please set your GOOGLE_API_KEY environment variable.")


def extract_content_from_pdf(pdf_path):
    """
    Extracts text and images from a PDF file and prepares them for the Gemini API.
    """
    print(f"Processing PDF: {pdf_path}...")
    content_parts = []
    
    try:
        doc = fitz.open(pdf_path)
    except Exception as e:
        print(f"Error opening or reading PDF file: {e}")
        return None

    total_pages = len(doc)
    print(f"PDF has {total_pages} pages.")

    # Loop through pages and provide progress updates
    for page_num in range(total_pages):
        # Print progress on the same line to create a simple loading effect
        print(f"\r -> Processing Page: {page_num + 1}/{total_pages}", end="")
        
        page = doc.load_page(page_num)
        
        text = page.get_text("text")
        if text.strip():
            content_parts.append(f"\n--- Page {page_num+1} Text ---\n")
            content_parts.append(text)
            
        image_list = page.get_images(full=True)
        for img_index, img in enumerate(image_list):
            xref = img[0]
            try:
                base_image = doc.extract_image(xref)
                image_bytes = base_image["image"]
                image = Image.open(io.BytesIO(image_bytes))
                content_parts.append(f"\n--- Image on Page {page_num+1} ---")
                content_parts.append(image)
            except Exception as e:
                print(f"\nWarning: Could not extract image {img_index} on page {page_num+1}. Error: {e}")

    print("\nPDF processing complete. Content extracted.") # Add a newline after the progress indicator
    return content_parts

def get_key_points_from_gemini(content):
    """
    Sends the extracted PDF content to Gemini and asks for key points.
    
    Args:
        content (list): A list of text and image parts from the PDF.

    Returns:
        str: The generated key points from Gemini.
    """
    if not content:
        return "No content was extracted from the PDF."

    # Use the gemini-pro-vision model for multimodal input
    model = genai.GenerativeModel('gemini-1.5-flash')
    
    # The prompt to guide the model
    prompt = """
    You are an expert analyst. Based on the following content extracted from a PDF, which includes text and images,
    please provide a concise summary of the key points. Organize the points clearly.
    Analyze both the text and the visuals (charts, diagrams, photos) to form a comprehensive understanding.
    
    Here is the content:
    """
    
    # Combine the prompt with the extracted content
    full_prompt = [prompt] + content
    
    print("Sending request to Gemini... This may take a moment.")
    try:
        response = model.generate_content(full_prompt)
        return response.text
    except Exception as e:
        return f"An error occurred while communicating with the Gemini API: {e}"

def main():
    """
    Main function to run the PDF summarization script.
    """
    if len(sys.argv) < 2:
        print("Usage: python summarize_pdf.py <path_to_your_pdf_file>")
        sys.exit(1)
        
    pdf_file_path = sys.argv[1]
    
    if not os.path.exists(pdf_file_path):
        print(f"Error: The file '{pdf_file_path}' was not found.")
        sys.exit(1)

    # Step 1: Extract content from the PDF
    pdf_content = extract_content_from_pdf(pdf_file_path)
    
    if pdf_content is None:
        sys.exit("Failed to process the PDF file.")

    # Step 2: Get key points from Gemini
    key_points = get_key_points_from_gemini(pdf_content)
    
    # Step 3: Print the result
    print("\n" + "="*50)
    print("      Key Points from the PDF provided by Gemini")
    print("="*50 + "\n")
    print(key_points)


if __name__ == "__main__":
    main()