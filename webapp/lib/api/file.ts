import { api } from ".";

type FileItem = {
  file_path: string;
  file_url: string;
  post_id: number;
};

interface FileBody {
  files: FileItem[];
}

export const uploadFile = (file: File) => {
  const formData = new FormData();
  formData.append("file", file);

  return api.post("/file/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};
