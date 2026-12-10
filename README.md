# AmodalGrasp

Completion-Consistent Open-Vocabulary Grasping from a Single RGB-D View.

This repository hosts the project website. Publish the root of `main` with GitHub Pages. To preview it locally, run `python -m http.server 8890 --bind 127.0.0.1` and open `http://127.0.0.1:8890/`.

The interactive gallery displays six reconstructed scenes. The grasping media are recorded simulations. The white-bottle selection clip is a qualitative example: a selected rank-six single-completion grasp shown with a gripper close-up, alongside the first-ranked multiple-completion grasp. Both lift and hold; their peak target-to-gripper displacement from lift to trial end was 42.8 mm and 4.5 mm, respectively, with the same candidate pool and 2F-85 control. This is not a paired first-choice benchmark. The interactive scene assets are display copies and are not the geometry used for grasp evaluation.

Site layout adapted from [SceneComplete](https://scenecomplete.github.io/) and [LERF](https://www.lerf.io/). The original template's legacy assets remain in the repository and are not presented as AmodalGrasp results. See [template license](SCENECOMPLETE-LICENSE.txt) and [viewer license](static/vendor/LICENSE.model-viewer).
